import { createInitialShadowWallState } from "./shadowWallData";
import { ChamberState } from "./shadowWall.types";

export type ChamberAction =
  | { type: "OBSERVE"; nearShadow: boolean }
  | { type: "PREWAVE" }
  | { type: "FOLLOW_SHADOW"; nearShadow: boolean }
  | { type: "BUMP_OBSTACLE"; label: string }
  | { type: "REGEN_LANTERN" }
  | { type: "LOAD_SLOT"; nextState: ChamberState; notice: string }
  | { type: "RESET" };

function appendLog(log: string[], entry: string): string[] {
  return [...log.slice(-7), entry];
}

export function shadowWallReducer(
  state: ChamberState,
  action: ChamberAction
): ChamberState {
  switch (action.type) {
    case "LOAD_SLOT":
      return {
        ...action.nextState,
        log: appendLog(action.nextState.log, action.notice),
      };

    case "RESET":
      return createInitialShadowWallState();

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
      const bumpMsg = `Collided with ${action.label} (+2 Entropy).`;
      const lastEntry = state.log[state.log.length - 1];
      if (lastEntry === bumpMsg) {
        return {
          ...state,
          resources: { ...state.resources, entropy: nextEntropy },
        };
      }
      return {
        ...state,
        resources: { ...state.resources, entropy: nextEntropy },
        log: appendLog(state.log, bumpMsg),
      };
    }

    case "OBSERVE": {
      if (!action.nearShadow) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Move closer to the shadow before pressing E to observe."
          ),
        };
      }
      if (state.resources.lantern < 5) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Lantern focus is too low (< 5). Wait for Lantern to recharge."
          ),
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
          log: appendLog(
            state.log,
            "Observed shadow (-5 Lantern, +5 Knowledge): wing-like motion repeats."
          ),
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
          log: appendLog(
            state.log,
            "12-second cycle verified (+10 Knowledge, +5 Insight). PRE-WAVES (Q) unlocked."
          ),
        };
      }

      return {
        ...state,
        resources: {
          ...state.resources,
          lantern: Math.max(0, state.resources.lantern - 5),
          knowledge: state.resources.knowledge + 2,
        },
        log: appendLog(
          state.log,
          "Re-verified 12s cadence (+2 Knowledge). Press Q for PRE-WAVES or F to follow source."
        ),
      };
    }

    case "PREWAVE": {
      if (!state.preWaveUnlocked) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Detect the shadow pattern first (press E twice near the shadow)."
          ),
        };
      }
      if (state.resources.insight < 10) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Not enough Insight (requires 10 Insight) to project PRE-WAVES."
          ),
        };
      }
      return {
        ...state,
        resources: {
          ...state.resources,
          insight: Math.max(0, state.resources.insight - 10),
        },
        log: appendLog(
          state.log,
          "PRE-WAVES (-10 Insight): Bird 37% | Machine 29% | Reflection 16% | Unknown 18%."
        ),
      };
    }

    case "FOLLOW_SHADOW": {
      if (!state.patternDetected) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Identify the 12-second pattern with E before following the source."
          ),
        };
      }
      if (!action.nearShadow && !state.completed) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Close the distance to the moving shadow, then press F to trace its source."
          ),
        };
      }
      if (state.completed) {
        return {
          ...state,
          log: appendLog(
            state.log,
            "Chamber complete. Leonardo: 'Most travelers saw a shadow. You followed it.'"
          ),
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
        log: appendLog(
          state.log,
          "Found Ancient Mechanical Bird behind stone pillars (+20 Knowledge, -10 Entropy). Leonardo emerges; Flight unlocked."
        ),
      };
    }

    default:
      return state;
  }
}