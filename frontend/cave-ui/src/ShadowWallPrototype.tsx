import React, { useEffect, useReducer, useState } from "react";

export type ResourceType = "lantern" | "insight" | "knowledge" | "entropy";
export type SaveSlotId = "slot-1" | "slot-2" | "slot-3";

export interface Resources {
  lantern: number;   // 0..100 (Observation / Focus)
  insight: number;   // 0..100 (PRE-WAVE simulation capacity)
  knowledge: number; // Verified truth / discovery points
  entropy: number;   // 0..100 (Disorder / false assumptions)
}

export interface TeleTreeNode {
  id: string;
  title: string;
  unlocked: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlayerPos {
  x: number;
  y: number;
}

export interface ChamberState {
  id: string;
  title: string;
  description: string;
  objective: string;
  completed: boolean;
  shadowObserved: boolean;
  patternDetected: boolean;
  preWaveUnlocked: boolean;
  mechanicalBirdFound: boolean;
  leonardoUnlocked: boolean;
  resources: Resources;
  teleTree: TeleTreeNode[];
  log: string[];
}

export interface SlotPayload {
  state: ChamberState;
  player: PlayerPos;
  savedAt: string;
}

const VIEWPORT_W = 640;
const VIEWPORT_H = 360;
const PLAYER_SIZE = 24;
const PLAYER_SPEED = 14;
const SHADOW_SIZE = 34;
const INTERACT_RADIUS = 78;

const SAVE_SLOTS: { id: SaveSlotId; label: string }[] = [
  { id: "slot-1", label: "Slot 1" },
  { id: "slot-2", label: "Slot 2" },
  { id: "slot-3", label: "Slot 3" },
];

const OBSTACLES: Rect[] = [
  { x: 140, y: 75, w: 48, h: 90 },
  { x: 310, y: 195, w: 64, h: 48 },
  { x: 465, y: 65, w: 46, h: 110 },
];

function createInitialChamberState(): ChamberState {
  return {
    id: "shadow-wall",
    title: "Shadow Wall",
    description:
      "Golden Bough -> Cave Entrance -> Shadow Wall. A shifting shadow glides across the stone wall.",
    objective:
      "Approach the shadow, observe (E) to detect its 12s cycle, inspect PRE-WAVES (Q), and follow the source (F).",
    completed: false,
    shadowObserved: false,
    patternDetected: false,
    preWaveUnlocked: false,
    mechanicalBirdFound: false,
    leonardoUnlocked: false,
    resources: {
      lantern: 100,
      insight: 50,
      knowledge: 0,
      entropy: 0,
    },
    teleTree: [
      { id: "observation", title: "Observation", unlocked: false },
      { id: "pattern", title: "Pattern Recognition", unlocked: false },
      { id: "flight", title: "Flight", unlocked: false },
    ],
    log: ["Entered Chamber 001: Shadow Wall. Use WASD to move."],
  };
}

const INITIAL_PLAYER_POS: PlayerPos = { x: 64, y: 168 };

function storageKeyForSlot(slot: SaveSlotId): string {
  return `renzoverse_shadow_wall_v2_${slot}`;
}

function loadSlotPayload(slot: SaveSlotId): {
  state: ChamberState;
  player: PlayerPos;
  savedAt: string | null;
} {
  try {
    const raw = window.localStorage.getItem(storageKeyForSlot(slot));
    if (!raw) {
      return {
        state: createInitialChamberState(),
        player: { ...INITIAL_PLAYER_POS },
        savedAt: null,
      };
    }
    const parsed = JSON.parse(raw) as SlotPayload;
    if (!parsed?.state || !parsed?.player) {
      return {
        state: createInitialChamberState(),
        player: { ...INITIAL_PLAYER_POS },
        savedAt: null,
      };
    }
    return {
      state: parsed.state,
      player: parsed.player,
      savedAt: parsed.savedAt ?? null,
    };
  } catch {
    return {
      state: createInitialChamberState(),
      player: { ...INITIAL_PLAYER_POS },
      savedAt: null,
    };
  }
}

function persistSlotPayload(slot: SaveSlotId, state: ChamberState, player: PlayerPos): string {
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const payload: SlotPayload = { state, player, savedAt: timestamp };
  try {
    window.localStorage.setItem(storageKeyForSlot(slot), JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
  return timestamp;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

type ChamberAction =
  | { type: "OBSERVE"; nearShadow: boolean }
  | { type: "PREWAVE" }
  | { type: "FOLLOW_SHADOW"; nearShadow: boolean }
  | { type: "BUMP_OBSTACLE"; label: string }
  | { type: "REGEN_LANTERN" }
  | { type: "LOAD_SLOT"; nextState: ChamberState; notice: string }
  | { type: "RESET" };

function chamberReducer(state: ChamberState, action: ChamberAction): ChamberState {
  switch (action.type) {
    case "LOAD_SLOT":
      return {
        ...action.nextState,
        log: [...action.nextState.log.slice(-7), action.notice],
      };

    case "RESET":
      return createInitialChamberState();

    case "REGEN_LANTERN":
      if (state.completed || state.resources.lantern >= 100) return state;
      return {
        ...state,
        resources: {
          ...state.resources,
          lantern: Math.min(100, state.resources.lantern + 2),
        },
      };

    case "BUMP_OBSTACLE": {
      const nextEntropy = Math.min(100, state.resources.entropy + 2);
      const lastEntry = state.log[state.log.length - 1];
      const bumpMsg = `Collided with ${action.label} (+2 Entropy).`;
      if (lastEntry === bumpMsg) {
        return {
          ...state,
          resources: { ...state.resources, entropy: nextEntropy },
        };
      }
      return {
        ...state,
        resources: { ...state.resources, entropy: nextEntropy },
        log: [...state.log.slice(-7), bumpMsg],
      };
    }

    case "OBSERVE": {
      if (!action.nearShadow) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Move closer to the shadow before pressing E to observe.",
          ],
        };
      }
      if (state.resources.lantern < 5) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Lantern focus is too low (< 5). Wait for Lantern to recharge.",
          ],
        };
      }

      if (!state.shadowObserved) {
        return {
          ...state,
          shadowObserved: true,
          resources: {
            ...state.resources,
            lantern: Math.max(0, state.resources.lantern - 5),
            knowledge: state.resources.knowledge + 5,
          },
          log: [
            ...state.log.slice(-7),
            "Observed shadow (-5 Lantern, +5 Knowledge): wing-like motion repeats.",
          ],
        };
      }

      if (!state.patternDetected) {
        return {
          ...state,
          patternDetected: true,
          preWaveUnlocked: true,
          resources: {
            ...state.resources,
            lantern: Math.max(0, state.resources.lantern - 5),
            knowledge: state.resources.knowledge + 10,
            insight: Math.min(100, state.resources.insight + 5),
          },
          teleTree: state.teleTree.map((node) =>
            node.id === "observation" || node.id === "pattern"
              ? { ...node, unlocked: true }
              : node
          ),
          log: [
            ...state.log.slice(-7),
            "12-second cycle verified (+10 Knowledge, +5 Insight). PRE-WAVES (Q) unlocked.",
          ],
        };
      }

      return {
        ...state,
        resources: {
          ...state.resources,
          lantern: Math.max(0, state.resources.lantern - 5),
          knowledge: state.resources.knowledge + 2,
        },
        log: [
          ...state.log.slice(-7),
          "Re-verified 12s cadence (+2 Knowledge). Press Q for PRE-WAVES or F to follow source.",
        ],
      };
    }

    case "PREWAVE": {
      if (!state.preWaveUnlocked) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Detect the shadow pattern first (press E twice near the shadow).",
          ],
        };
      }
      if (state.resources.insight < 10) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Not enough Insight (requires 10 Insight) to project PRE-WAVES.",
          ],
        };
      }
      return {
        ...state,
        resources: {
          ...state.resources,
          insight: Math.max(0, state.resources.insight - 10),
        },
        log: [
          ...state.log.slice(-7),
          "PRE-WAVES (-10 Insight): Bird 37% | Machine 29% | Reflection 16% | Unknown 18%.",
        ],
      };
    }

    case "FOLLOW_SHADOW": {
      if (!state.patternDetected) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Identify the 12-second pattern with E before following the source.",
          ],
        };
      }
      if (!action.nearShadow && !state.completed) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Close the distance to the moving shadow, then press F to trace its source.",
          ],
        };
      }
      if (state.completed) {
        return {
          ...state,
          log: [
            ...state.log.slice(-7),
            "Chamber complete. Leonardo: 'Most travelers saw a shadow. You followed it.'",
          ],
        };
      }
      return {
        ...state,
        mechanicalBirdFound: true,
        leonardoUnlocked: true,
        completed: true,
        resources: {
          ...state.resources,
          knowledge: state.resources.knowledge + 20,
          insight: Math.min(100, state.resources.insight + 10),
          entropy: Math.max(0, state.resources.entropy - 10),
        },
        teleTree: state.teleTree.map((node) => ({ ...node, unlocked: true })),
        log: [
          ...state.log.slice(-7),
          "Found Ancient Mechanical Bird behind stone pillars (+20 Knowledge, -10 Entropy).",
          "Leonardo emerges: 'Most travelers saw a shadow. You followed it.' Flight unlocked.",
        ],
      };
    }

    default:
      return state;
  }
}

export const ShadowWallPrototype: React.FC = () => {
  const [activeSlot, setActiveSlot] = useState<SaveSlotId>("slot-1");
  const initialLoaded = loadSlotPayload("slot-1");

  const [state, dispatch] = useReducer(chamberReducer, initialLoaded.state);
  const [player, setPlayer] = useState<PlayerPos>(initialLoaded.player);
  const [slotTimestamps, setSlotTimestamps] = useState<Record<SaveSlotId, string | null>>({
    "slot-1": initialLoaded.savedAt,
    "slot-2": loadSlotPayload("slot-2").savedAt,
    "slot-3": loadSlotPayload("slot-3").savedAt,
  });

  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [bumpedObstacleIdx, setBumpedObstacleIdx] = useState<number | null>(null);
  const [lastSaveBanner, setLastSaveBanner] = useState<string>(
    initialLoaded.savedAt ? `Loaded Slot 1 (${initialLoaded.savedAt})` : "New run in Slot 1"
  );

  // 12-second repeating patrol cycle across the Shadow Wall
  const cycleSec = elapsedSec % 12;
  const phase = cycleSec / 12; // 0..1 every 12 seconds
  const shadowX = 210 + Math.sin(phase * Math.PI * 2) * 155;
  const shadowY = 115 + Math.cos(phase * Math.PI * 4) * 32;

  const playerCenterX = player.x + PLAYER_SIZE / 2;
  const playerCenterY = player.y + PLAYER_SIZE / 2;
  const shadowCenterX = shadowX + SHADOW_SIZE / 2;
  const shadowCenterY = shadowY + SHADOW_SIZE / 2;
  const distToShadow = Math.hypot(
    playerCenterX - shadowCenterX,
    playerCenterY - shadowCenterY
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

  // Auto-persist changes to the active save slot
  useEffect(() => {
    const ts = persistSlotPayload(activeSlot, state, player);
    setSlotTimestamps((prev) => ({ ...prev, [activeSlot]: ts }));
  }, [activeSlot, state, player]);

  useEffect(() => {
    if (bumpedObstacleIdx === null) return;
    const t = window.setTimeout(() => setBumpedObstacleIdx(null), 260);
    return () => window.clearTimeout(t);
  }, [bumpedObstacleIdx]);

  const handleSelectSlot = (slot: SaveSlotId) => {
    if (slot === activeSlot) return;
    persistSlotPayload(activeSlot, state, player);
    const loaded = loadSlotPayload(slot);
    setActiveSlot(slot);
    setPlayer(loaded.player);
    setSlotTimestamps((prev) => ({ ...prev, [slot]: loaded.savedAt }));
    setLastSaveBanner(
      loaded.savedAt ? `Switched to ${slot} (saved ${loaded.savedAt})` : `Switched to ${slot} (fresh)`
    );
    dispatch({
      type: "LOAD_SLOT",
      nextState: loaded.state,
      notice: `Loaded ${slot.toUpperCase()}.`,
    });
  };

  const handleManualSave = () => {
    const ts = persistSlotPayload(activeSlot, state, player);
    setSlotTimestamps((prev) => ({ ...prev, [activeSlot]: ts }));
    setLastSaveBanner(`Saved ${activeSlot} at ${ts}`);
  };

  const handleResetSlot = () => {
    const freshState = createInitialChamberState();
    const freshPlayer = { ...INITIAL_PLAYER_POS };
    setPlayer(freshPlayer);
    dispatch({ type: "RESET" });
    const ts = persistSlotPayload(activeSlot, freshState, freshPlayer);
    setSlotTimestamps((prev) => ({ ...prev, [activeSlot]: ts }));
    setLastSaveBanner(`Reset ${activeSlot}`);
  };

  const movePlayer = (dx: number, dy: number) => {
    setPlayer((prev) => {
      const candidateX = clamp(prev.x + dx, 8, VIEWPORT_W - PLAYER_SIZE - 8);
      const candidateY = clamp(prev.y + dy, 8, VIEWPORT_H - PLAYER_SIZE - 8);

      const hitXIdx = OBSTACLES.findIndex((obs) =>
        rectsOverlap({ x: candidateX, y: prev.y, w: PLAYER_SIZE, h: PLAYER_SIZE }, obs)
      );
      const nextX = hitXIdx === -1 ? candidateX : prev.x;

      const hitYIdx = OBSTACLES.findIndex((obs) =>
        rectsOverlap({ x: nextX, y: candidateY, w: PLAYER_SIZE, h: PLAYER_SIZE }, obs)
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
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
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
  });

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
      {/* Header + Save Slot Selector */}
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
            ACT I • GOLDEN BOUGH -&gt; CAVE ENTRANCE -&gt; {state.title.toUpperCase()}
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
                onClick={() => handleSelectSlot(slot.id)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 6,
                  border: isSelected ? "1px solid #58a6ff" : "1px solid #30363d",
                  backgroundColor: isSelected ? "#1f3a5f" : "#161b22",
                  color: "#e6edf3",
                  fontSize: 12,
                  cursor: "pointer",
                }}
                title={
                  slotTimestamps[slot.id]
                    ? `Saved at ${slotTimestamps[slot.id]}`
                    : "Empty / unsaved slot"
                }
              >
                {slot.label} {slotTimestamps[slot.id] ? `(${slotTimestamps[slot.id]})` : ""}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleManualSave}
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
            onClick={handleResetSlot}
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

      {/* Resources Bar */}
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

      {/* Main Arena + TELE-TREE / Log */}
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
            {/* Cycle readout */}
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
              Cycle: {cycleSec.toFixed(1)}s / 12.0s |{" "}
              {nearShadow ? "In Shadow Range" : `Distance: ${Math.round(distToShadow)}px`}
            </div>

            {/* Chamber Obstacles */}
            {OBSTACLES.map((obs, idx) => {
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

            {/* Moving Shadow */}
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

            {/* Explorer (Player) */}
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

            {/* Completion Overlay */}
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

          {/* Action & D-Pad Controls */}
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
              <button type="button" onClick={() => movePlayer(-PLAYER_SPEED, 0)}>
                A
              </button>
              <button type="button" onClick={() => movePlayer(0, -PLAYER_SPEED)}>
                W
              </button>
              <button type="button" onClick={() => movePlayer(0, PLAYER_SPEED)}>
                S
              </button>
              <button type="button" onClick={() => movePlayer(PLAYER_SPEED, 0)}>
                D
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: TELE-TREE + Event Log */}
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
        {lastSaveBanner} | Keys: WASD / Arrows = Move, E = Observe, Q = PRE-WAVES, F = Follow
      </div>
    </div>
  );
};

export default ShadowWallPrototype;