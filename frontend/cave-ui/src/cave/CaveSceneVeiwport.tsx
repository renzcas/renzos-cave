import React, { useEffect, useRef } from "react";
import { CaveWorldState, initialCaveState } from "./chamberState";
import { CaveWorldScene } from "./WorldScene";

interface CaveSceneViewportProps {
  worldState?: CaveWorldState;
  className?: string;
  style?: React.CSSProperties;
}

export const CaveSceneViewport: React.FC<CaveSceneViewportProps> = ({
  worldState = initialCaveState,
  className = "",
  style,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CaveWorldScene | null>(null);
  const initialStateRef = useRef<CaveWorldState>(worldState);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new CaveWorldScene(el, initialStateRef.current);
    sceneRef.current = scene;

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

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: "100%",
        height: "100%",
        minHeight: "360px",
        position: "relative",
        overflow: "hidden",
        ...style,
      }}
    />
  );
};