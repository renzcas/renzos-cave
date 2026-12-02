import React, { useEffect, useRef } from "react";
import { CaveWorldState, initialCaveState } from "./chamberState";
import type { Phase1State } from "./phase1Cave";
import type { PlayerPosition } from "./phase1Checkpoint";
import { CaveWorldScene } from "./WorldScene";

export type WorldInteractTarget =
  | "golden-bough"
  | "cave-entrance"
  | "shadow-wall"
  | "tele-tree"
  | "ancient-tablet"
  | "level-one-entrance"
  | "first-chamber-relic";

interface CaveSceneViewportProps {
  worldState?: CaveWorldState;
  phase1State: Phase1State;
  initialPlayerPosition: PlayerPosition;
  onInteract?: (target: WorldInteractTarget) => void;
  onPlayerPositionChange?: (position: PlayerPosition) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const CaveSceneViewport: React.FC<CaveSceneViewportProps> = ({
  worldState = initialCaveState,
  phase1State,
  initialPlayerPosition,
  onInteract,
  onPlayerPositionChange,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CaveWorldScene | null>(null);
  const initialStateRef = useRef<CaveWorldState>(worldState);
  const initialPhase1StateRef = useRef<Phase1State>(phase1State);
  const initialPlayerPositionRef = useRef<PlayerPosition>(initialPlayerPosition);
  const [interactionPrompt, setInteractionPrompt] = React.useState(
    "Click the world to control the explorer · WASD/arrows move · E interacts nearby"
  );
  const [avatarStatus, setAvatarStatus] = React.useState(
    "Loading temporary Emberblade avatar."
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new CaveWorldScene(
      el,
      initialStateRef.current,
      initialPhase1StateRef.current,
      initialPlayerPositionRef.current
    );
    sceneRef.current = scene;
    scene.setOnPromptChange(setInteractionPrompt);
    scene.setOnInteract(onInteract);
    scene.setOnPlayerPositionChange(onPlayerPositionChange);
    scene.setOnPlayerAvatarStatusChange(setAvatarStatus);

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

  useEffect(() => {
    sceneRef.current?.setOnPlayerPositionChange(onPlayerPositionChange);
  }, [onPlayerPositionChange]);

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
        <div>{interactionPrompt}</div>
        <div style={{ marginTop: 4, color: "#cbd5e1", fontSize: 11 }}>
          {avatarStatus}
        </div>
      </div>
    </div>
  );
};