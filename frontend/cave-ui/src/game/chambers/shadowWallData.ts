import { ChamberState, PlayerPos, Rect, SaveSlotId } from "./shadowWall.types";

export const VIEWPORT_W = 640;
export const VIEWPORT_H = 360;
export const PLAYER_SIZE = 24;
export const PLAYER_SPEED = 14;
export const SHADOW_SIZE = 34;
export const INTERACT_RADIUS = 78;
export const SHADOW_CYCLE_SECONDS = 12;

export const SAVE_SLOTS: { id: SaveSlotId; label: string }[] = [
  { id: "slot-1", label: "Slot 1" },
  { id: "slot-2", label: "Slot 2" },
  { id: "slot-3", label: "Slot 3" },
];

export const SHADOW_WALL_OBSTACLES: Rect[] = [
  { x: 140, y: 75, w: 48, h: 90 },
  { x: 310, y: 195, w: 64, h: 48 },
  { x: 465, y: 65, w: 46, h: 110 },
];

export const INITIAL_PLAYER_POS: PlayerPos = { x: 64, y: 168 };

export function createInitialShadowWallState(): ChamberState {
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

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}