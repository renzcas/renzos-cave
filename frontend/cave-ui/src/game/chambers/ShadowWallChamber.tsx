import React, { useCallback, useEffect, useReducer, useState } from "react";
import {
  clamp,
  createInitialShadowWallState,
  INITIAL_PLAYER_POS,
  INTERACT_RADIUS,
  PLAYER_SIZE,
  PLAYER_SPEED,
  rectsOverlap,
  SAVE_SLOTS,
  SHADOW_CYCLE_SECONDS,
  SHADOW_SIZE,
  SHADOW_WALL_OBSTACLES,
  VIEWPORT_H,
  VIEWPORT_W,
} from "./shadowWallData";
import { shadowWallReducer } from "./shadowWallReducer";
import { ChamberState, PlayerPos } from "./shadowWall.types";
import { useShadowWallSaveSlots } from "./useShadowWallSaveSlots";

export interface ShadowWallChamberProps {
  onComplete?: (summary: {
    knowledge: number;
    insight: number;
    entropy: number;
  }) => void;
}

export const ShadowWallChamber: React.FC<ShadowWallChamberProps> = ({
  onComplete,
}) => {
  const [state, dispatch] = useReducer(
    shadowWallReducer,
    undefined,
    createInitialShadowWallState
  );
  const [player, setPlayer] = useState<PlayerPos>(() => ({
    ...INITIAL_PLAYER_POS,
  }));
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [bumpedObstacleIdx, setBumpedObstacleIdx] = useState<number | null>(
    null
  );
  const notifiedCompletionRef = React.useRef(false);

  const handleLoadSlotState = useCallback(
    (nextState: ChamberState, notice: string) => {
      dispatch({ type: "LOAD_SLOT", nextState, notice });
    },
    []
  );

  const handleResetState = useCallback(() => {
    dispatch({ type: "RESET" });
  }, []);

  const {
    activeSlot,
    slotTimestamps,
    statusBanner,
    selectSlot,
    saveNow,
    resetCurrentSlot,
  } = useShadowWallSaveSlots({
    state,
    player,
    setPlayer,
    onLoadSlotState: handleLoadSlotState,
    onResetState: handleResetState,
  });

  useEffect(() => {
    if (!state.completed) {
      notifiedCompletionRef.current = false;
      return;
    }
    if (notifiedCompletionRef.current) return;
    notifiedCompletionRef.current = true;
    onComplete?.({
      knowledge: state.resources.knowledge,
      insight: state.resources.insight,
      entropy: state.resources.entropy,
    });
  }, [
    state.completed,
    state.resources.knowledge,
    state.resources.insight,
    state.resources.entropy,
    onComplete,
  ]);

  const cycleSec = elapsedSec % SHADOW_CYCLE_SECONDS;
  const phase = cycleSec / SHADOW_CYCLE_SECONDS;
  const shadowX = 210 + Math.sin(phase * Math.PI * 2) * 155;
  const shadowY = 115 + Math.cos(phase * Math.PI * 4) * 32;

  const distToShadow = Math.hypot(
    player.x + PLAYER_SIZE / 2 - (shadowX + SHADOW_SIZE / 2),
    player.y + PLAYER_SIZE / 2 - (shadowY + SHADOW_SIZE / 2)
  );
  const nearShadow = distToShadow <= INTERACT_RADIUS;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 0.1);
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const regen = window.setInterval(() => {
      dispatch({ type: "REGEN_LANTERN" });
    }, 1500);
    return () => window.clearInterval(regen);
  }, []);

  useEffect(() => {
    if (bumpedObstacleIdx === null) return;
    const timeout = window.setTimeout(() => setBumpedObstacleIdx(null), 260);
    return () => window.clearTimeout(timeout);
  }, [bumpedObstacleIdx]);

  const movePlayer = useCallback((dx: number, dy: number) => {
    setPlayer((prev) => {
      const candidateX = clamp(prev.x + dx, 8, VIEWPORT_W - PLAYER_SIZE - 8);
      const candidateY = clamp(prev.y + dy, 8, VIEWPORT_H - PLAYER_SIZE - 8);

      const hitXIdx = SHADOW_WALL_OBSTACLES.findIndex((obs) =>
        rectsOverlap(
          { x: candidateX, y: prev.y, w: PLAYER_SIZE, h: PLAYER_SIZE },
          obs
        )
      );
      const nextX = hitXIdx === -1 ? candidateX : prev.x;

      const hitYIdx = SHADOW_WALL_OBSTACLES.findIndex((obs) =>
        rectsOverlap(
          { x: nextX, y: candidateY, w: PLAYER_SIZE, h: PLAYER_SIZE },
          obs
        )
      );
      const nextY = hitYIdx === -1 ? candidateY : prev.y;

      const collidedIdx = hitXIdx !== -1 ? hitXIdx : hitYIdx;
      if (collidedIdx !== -1) {
        setBumpedObstacleIdx(collidedIdx);
        dispatch({
          type: "BUMP_OBSTACLE",
          label: `Stone Pillar #${collidedIdx + 1}`,
        });
      }

      return { x: nextX, y: nextY };
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
        ].includes(key)
      ) {
        e.preventDefault();
      }
      if (key === "w" || key === "arrowup") movePlayer(0, -PLAYER_SPEED);
      else if (key === "s" || key === "arrowdown") movePlayer(0, PLAYER_SPEED);
      else if (key === "a" || key === "arrowleft") movePlayer(-PLAYER_SPEED, 0);
      else if (key === "d" || key === "arrowright") movePlayer(PLAYER_SPEED, 0);
      else if (key === "e") dispatch({ type: "OBSERVE", nearShadow });
      else if (key === "q") dispatch({ type: "PREWAVE" });
      else if (key === "f") dispatch({ type: "FOLLOW_SHADOW", nearShadow });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [movePlayer, nearShadow]);

  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, sans-serif",
        backgroundColor: "#0d1117",
        color: "#e6edf3",
        padding: 16,
        borderRadius: 12,
        border: "1px solid #30363d",
        maxWidth: 980,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          marginBottom: 12,
          paddingBottom: 10,
          borderBottom: "1px solid #21262d",
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: "#8b949e" }}>
            ACT I • GOLDEN BOUGH -&gt; CAVE ENTRANCE -&gt;{" "}
            {state.title.toUpperCase()}
          </div>
          <h2 style={{ margin: "2px 0", fontSize: 20 }}>
            Chamber 001: {state.title}
          </h2>
          <div style={{ fontSize: 13, color: "#9ee6b8" }}>{state.objective}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {SAVE_SLOTS.map((slot) => {
            const isSelected = slot.id === activeSlot;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => selectSlot(slot.id)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 6,
                  border: isSelected ? "1px solid #58a6ff" : "1px solid #30363d",
                  backgroundColor: isSelected ? "#1f3a5f" : "#161b22",
                  color: "#e6edf3",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                {slot.label}{" "}
                {slotTimestamps[slot.id] ? `(${slotTimestamps[slot.id]})` : ""}
              </button>
            );
          })}
          <button
            type="button"
            onClick={saveNow}
            style={{
              padding: "6px 10px",
              borderRadius: 6,
              border: "1px solid #238636",
              backgroundColor: "#1b4721",
              color: "#aff5b4",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Save
          </button>
          <button
            type="button"
            onClick={resetCurrentSlot}
            style={{
              padding: "6px 10px",
              borderRadius: 6,
              border: "1px solid #da3633",
              backgroundColor: "#3d1416",
              color: "#ffa198",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            Reset Slot
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(120px, 1fr))",
          gap: 8,
          marginBottom: 12,
        }}
      >
        {(
          [
            ["Lantern", state.resources.lantern, "#f0b72f"],
            ["Insight", state.resources.insight, "#58a6ff"],
            ["Knowledge", state.resources.knowledge, "#3fb950"],
            ["Entropy", state.resources.entropy, "#f85149"],
          ] as const
        ).map(([label, value, color]) => (
          <div
            key={label}
            style={{
              backgroundColor: "#161b22",
              border: "1px solid #30363d",
              borderRadius: 8,
              padding: "8px 10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
            <div
              style={{
                height: 6,
                backgroundColor: "#21262d",
                borderRadius: 4,
                marginTop: 6,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${clamp(value, 0, 100)}%`,
                  height: "100%",
                  backgroundColor: color,
                  transition: "width 150ms ease",
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        <div>
          <div
            style={{
              position: "relative",
              width: VIEWPORT_W,
              height: VIEWPORT_H,
              maxWidth: "100%",
              background: "radial-gradient(circle at 60% 35%, #192231 0%, #0b0e14 85%)",
              border: "1px solid #30363d",
              borderRadius: 10,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 10,
                fontSize: 11,
                color: "#8b949e",
                backgroundColor: "rgba(13,17,23,0.75)",
                padding: "3px 7px",
                borderRadius: 5,
              }}
            >
              Cycle: {cycleSec.toFixed(1)}s / {SHADOW_CYCLE_SECONDS.toFixed(1)}s |{" "}
              {nearShadow ? "In Shadow Range" : `Distance: ${Math.round(distToShadow)}px`}
            </div>

            {SHADOW_WALL_OBSTACLES.map((obs, idx) => {
              const isBumped = bumpedObstacleIdx === idx;
              return (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    left: obs.x,
                    top: obs.y,
                    width: obs.w,
                    height: obs.h,
                    backgroundColor: isBumped ? "#5c1d24" : "#242c37",
                    border: isBumped ? "2px solid #f85149" : "1px solid #484f58",
                    borderRadius: 6,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    color: isBumped ? "#ffa198" : "#8b949e",
                    transition: "background-color 120ms ease",
                  }}
                >
                  Rock #{idx + 1}
                </div>
              );
            })}

            <div
              style={{
                position: "absolute",
                left: shadowX,
                top: shadowY,
                width: SHADOW_SIZE,
                height: SHADOW_SIZE,
                borderRadius: "50%",
                backgroundColor: "rgba(25, 29, 38, 0.92)",
                border: nearShadow ? "2px solid #f0b72f" : "1px dashed #6e7681",
                boxShadow: "0 0 22px rgba(0, 0, 0, 0.85)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 10,
                color: "#c9d1d9",
              }}
            >
              {state.mechanicalBirdFound ? "Bird" : "Shadow"}
            </div>

            <div
              style={{
                position: "absolute",
                left: player.x,
                top: player.y,
                width: PLAYER_SIZE,
                height: PLAYER_SIZE,
                borderRadius: 6,
                backgroundColor: "#f0b72f",
                border: "2px solid #fff3bf",
                boxShadow: "0 0 14px rgba(240, 183, 47, 0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 10,
                fontWeight: 700,
                color: "#0d1117",
              }}
            >
              P1
            </div>

            {state.completed && (
              <div
                style={{
                  position: "absolute",
                  inset: 14,
                  backgroundColor: "rgba(13, 17, 23, 0.9)",
                  border: "1px solid #3fb950",
                  borderRadius: 8,
                  padding: 16,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <div style={{ color: "#3fb950", fontWeight: 700, fontSize: 16 }}>
                  Chamber 001 Complete — Mechanical Bird &amp; Leonardo Encountered
                </div>
                <div style={{ fontSize: 13, color: "#e6edf3" }}>
                  &ldquo;Most travelers saw a shadow. You followed it.&rdquo;
                </div>
                <div style={{ fontSize: 12, color: "#8b949e" }}>
                  Knowledge: {state.resources.knowledge} | Insight: {state.resources.insight} |
                  Entropy: {state.resources.entropy}
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 10,
              marginTop: 10,
            }}
          >
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => dispatch({ type: "OBSERVE", nearShadow })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #58a6ff",
                  backgroundColor: "#161b22",
                  color: "#e6edf3",
                  cursor: "pointer",
                }}
              >
                Observe (E)
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: "PREWAVE" })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #30363d",
                  backgroundColor: state.preWaveUnlocked ? "#161b22" : "#0d1117",
                  color: state.preWaveUnlocked ? "#e6edf3" : "#6e7681",
                  cursor: "pointer",
                }}
              >
                PRE-WAVES (Q)
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: "FOLLOW_SHADOW", nearShadow })}
                style={{
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #3fb950",
                  backgroundColor: "#161b22",
                  color: "#e6edf3",
                  cursor: "pointer",
                }}
              >
                Follow Shadow (F)
              </button>
            </div>

            <div style={{ display: "flex", gap: 4 }}>
              <button type="button" onClick={() => movePlayer(-PLAYER_SPEED, 0)}>A</button>
              <button type="button" onClick={() => movePlayer(0, -PLAYER_SPEED)}>W</button>
              <button type="button" onClick={() => movePlayer(0, PLAYER_SPEED)}>S</button>
              <button type="button" onClick={() => movePlayer(PLAYER_SPEED, 0)}>D</button>
            </div>
          </div>
        </div>

        <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              backgroundColor: "#161b22",
              border: "1px solid #30363d",
              borderRadius: 8,
              padding: 10,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>TELE-TREE</div>
            {state.teleTree.map((node) => (
              <div
                key={node.id}
                style={{
                  fontSize: 12,
                  padding: "4px 6px",
                  borderRadius: 4,
                  marginBottom: 4,
                  backgroundColor: node.unlocked ? "#132a1c" : "#0d1117",
                  color: node.unlocked ? "#7ee787" : "#8b949e",
                  border: node.unlocked ? "1px solid #238636" : "1px solid #21262d",
                }}
              >
                {node.unlocked ? "[Unlocked]" : "[Locked]"} {node.title}
              </div>
            ))}
          </div>

          <div
            style={{
              backgroundColor: "#161b22",
              border: "1px solid #30363d",
              borderRadius: 8,
              padding: 10,
              flex: 1,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>Event Log</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12 }}>
              {state.log.map((entry, i) => (
                <div key={i} style={{ color: "#c9d1d9" }}>
                  - {entry}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 10, fontSize: 11, color: "#8b949e" }}>
        {statusBanner} | Keys: WASD / Arrows = Move, E = Observe, Q = PRE-WAVES, F = Follow
      </div>
    </div>
  );
};

export default ShadowWallChamber;
