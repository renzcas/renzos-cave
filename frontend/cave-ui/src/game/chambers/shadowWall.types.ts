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