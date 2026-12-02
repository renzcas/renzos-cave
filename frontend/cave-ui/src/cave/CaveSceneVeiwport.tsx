import React, { useEffect, useRef } from "react";
import { CaveWorldState, initialCaveState } from "./chamberState";
import type { Phase1State } from "./phase1Cave";
import { CaveWorldScene } from "./WorldScene";

export type WorldInteractTarget =
  | "golden-bough"
  | "cave-entrance"
  | "shadow-wall"
  | "tele-tree";

interface CaveSceneViewportProps {
  worldState?: CaveWorldState;
  phase1State: Phase1State;
  onInteract?: (target: WorldInteractTarget) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const CaveSceneViewport: React.FC<CaveSceneViewportProps> = ({
  worldState = initialCaveState,
  phase1State,
  onInteract,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CaveWorldScene | null>(null);
  const initialStateRef = useRef<CaveWorldState>(worldState);
  const initialPhase1StateRef = useRef<Phase1State>(phase1State);
  const [interactionPrompt, setInteractionPrompt] = React.useState(
    "Click the world to control Trog · WASD/arrows move · E interacts nearby"
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new CaveWorldScene(
      el,
      initialStateRef.current,
      initialPhase1StateRef.current
    );
    sceneRef.current = scene;
    scene.setOnPromptChange(setInteractionPrompt);
    scene.setOnInteract(onInteract);

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (sceneRef.current && worldState) {
      void sceneRef.current.applyState(worldState);
    }
  }, [worldState]);

  useEffect(() => {
    sceneRef.current?.setPhase1State(phase1State);
  }, [phase1State]);

  useEffect(() => {
    sceneRef.current?.setOnInteract(onInteract);
  }, [onInteract]);

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        minHeight: "360px",
        position: "relative",
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        ref={containerRef}
        style={{ position: "absolute", inset: 0 }}
      />
      <div
        aria-live="polite"
        style={{
          position: "absolute",
          left: 12,
          bottom: 12,
          maxWidth: "calc(100% - 24px)",
          padding: "8px 10px",
          borderRadius: 6,
          color: "#f8fafc",
          background: "rgba(9, 11, 18, 0.78)",
          fontSize: 13,
          pointerEvents: "none",
        }}
      >
        {interactionPrompt}
      </div>
    </div>
  );
};