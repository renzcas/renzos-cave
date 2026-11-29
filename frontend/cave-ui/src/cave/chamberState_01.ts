export type CaveCharacterId =
  | "trog"
  | "croman"
  | "achilles"
  | "odysseus"
  | "aeneas";

export type ChamberViewMode = "three" | "all";

export type TeleCellStatus = "nominal" | "degraded" | "link-lost" | "unknown";

export interface TeleCellState {
  cellId?: string;
  signalStrength: number;
  coherence: number;
  tick?: number;
  status: TeleCellStatus;
  updatedAt?: string;
}

export interface TeleCellSnapshot {
  cellId?: string;
  signalStrength?: number;
  coherence?: number;
  tick?: number;
  status?: TeleCellStatus;
  updatedAt?: string;
}

export interface CaveChamberMeta {
  id: string;
  title: string;
  character: CaveCharacterId;
  roleLabel: string;
  prompt: string;
  defaultDepth: number;
  spriteUrl: string;
  glbUrl: string;
}

export interface CaveWorldState {
  activeChamberId: string;
  activeCharacter: CaveCharacterId;
  chamberMode: ChamberViewMode;
  fractalDepth: number;
  tension: number;
  ecology: number;
  lastSource?: string;
  teleCell: TeleCellState;
}

export interface EngineTelemetrySnapshot {
  source?: string;
  character?: CaveCharacterId | string;
  chamberId?: string;
  fractalDepth?: number;
  tension?: number;
  ecology?: number;
  threat?: number;
  corruption?: number;
  teleCell?: TeleCellSnapshot;
}

export const CAVE_CHAMBERS: CaveChamberMeta[] = [
  {
    id: "shadow-threshold",
    title: "Chamber 1: Shadow Threshold",
    character: "trog",
    roleLabel: "Trog — Cave Explorer & Shadow Guide",
    prompt: "Compare wall shadows against physical form before stepping deeper.",
    defaultDepth: 2,
    spriteUrl: "/assets/sprites/trog.png",
    glbUrl: "/assets/models/trog_chamber.glb",
  },
  {
    id: "twin-hearth",
    title: "Chamber 2: Twin Observation Alcove",
    character: "croman",
    roleLabel: "Croman — Counterpart & Field Observer",
    prompt: "Test how a second vantage point changes what a chamber reveals.",
    defaultDepth: 3,
    spriteUrl: "/assets/sprites/croman.png",
    glbUrl: "/assets/models/croman_alcove.glb",
  },
  {
    id: "bronze-trial",
    title: "Chamber 3: Threshold of Wrath",
    character: "achilles",
    roleLabel: "Achilles — High-Stakes Confrontation",
    prompt: "Evaluate decisive action when tension rises and margins tighten.",
    defaultDepth: 4,
    spriteUrl: "/assets/sprites/achilles.png",
    glbUrl: "/assets/models/achilles_trial.glb",
  },
  {
    id: "straits-of-return",
    title: "Chamber 4: Wayfinder's Passage",
    character: "odysseus",
    roleLabel: "Odysseus — Cunning & Return Arc",
    prompt: "Track shifting constraints and hold course toward the return.",
    defaultDepth: 5,
    spriteUrl: "/assets/sprites/odysseus.png",
    glbUrl: "/assets/models/odysseus_passage.glb",
  },
  {
    id: "founder-descent",
    title: "Chamber 5: Passage of Legacy",
    character: "aeneas",
    roleLabel: "Aeneas — Duty & Carried Order",
    prompt: "Carry earned order forward through heavy systemic pressure.",
    defaultDepth: 6,
    spriteUrl: "/assets/sprites/aeneas.png",
    glbUrl: "/assets/models/aeneas_legacy.glb",
  },
];

export function getVisibleChambers(mode: ChamberViewMode): CaveChamberMeta[] {
  return mode === "three" ? CAVE_CHAMBERS.slice(0, 3) : CAVE_CHAMBERS;
}

export const initialTeleCellState: TeleCellState = {
  signalStrength: 0,
  coherence: 0,
  status: "unknown",
};

export const initialCaveState: CaveWorldState = {
  activeChamberId: "shadow-threshold",
  activeCharacter: "trog",
  chamberMode: "three",
  fractalDepth: 2,
  tension: 20,
  ecology: 25,
  teleCell: { ...initialTeleCellState },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizePercent(value: number): number {
  const scaled = value >= 0 && value <= 1 ? value * 100 : value;
  return clamp(scaled, 0, 100);
}

function isValidCharacter(val: unknown): val is CaveCharacterId {
  return (
    val === "trog" ||
    val === "croman" ||
    val === "achilles" ||
    val === "odysseus" ||
    val === "aeneas"
  );
}

function applyTeleCellSnapshot(
  prevCell: TeleCellState,
  incoming?: TeleCellSnapshot
): TeleCellState {
  if (!incoming) {
    return prevCell;
  }

  const nextSignal =
    typeof incoming.signalStrength === "number"
      ? normalizePercent(incoming.signalStrength)
      : prevCell.signalStrength;

  const nextCoherence =
    typeof incoming.coherence === "number"
      ? normalizePercent(incoming.coherence)
      : prevCell.coherence;

  return {
    cellId: incoming.cellId ?? prevCell.cellId,
    signalStrength: nextSignal,
    coherence: nextCoherence,
    tick: typeof incoming.tick === "number" ? incoming.tick : prevCell.tick,
    status: incoming.status ?? prevCell.status,
    updatedAt: incoming.updatedAt ?? prevCell.updatedAt,
  };
}

export function setChamberModeState(
  prev: CaveWorldState,
  chamberMode: ChamberViewMode
): CaveWorldState {
  const visible = getVisibleChambers(chamberMode);
  const stillVisible = visible.some((c) => c.id === prev.activeChamberId);
  if (stillVisible) {
    return { ...prev, chamberMode };
  }
  const fallback = visible[0] ?? CAVE_CHAMBERS[0];
  return {
    ...prev,
    chamberMode,
    activeChamberId: fallback.id,
    activeCharacter: fallback.character,
    fractalDepth: fallback.defaultDepth,
  };
}

export function selectChamberState(
  prev: CaveWorldState,
  chamber: CaveChamberMeta
): CaveWorldState {
  return {
    ...prev,
    activeChamberId: chamber.id,
    activeCharacter: chamber.character,
    fractalDepth: chamber.defaultDepth,
  };
}

export function stepChamberMetrics(
  prev: CaveWorldState,
  deltaTension: number,
  deltaEcology: number
): CaveWorldState {
  return {
    ...prev,
    tension: clamp(prev.tension + deltaTension, 0, 100),
    ecology: clamp(prev.ecology + deltaEcology, 0, 100),
  };
}

export function applyEngineSnapshot(
  prev: CaveWorldState,
  snap: EngineTelemetrySnapshot
): CaveWorldState {
  const matchedChamber = snap.chamberId
    ? CAVE_CHAMBERS.find((c) => c.id === snap.chamberId)
    : undefined;

  const nextCharacter: CaveCharacterId = isValidCharacter(snap.character)
    ? snap.character
    : matchedChamber?.character ?? prev.activeCharacter;

  const nextChamberId = matchedChamber?.id ?? prev.activeChamberId;

  const derivedTension =
    typeof snap.tension === "number"
      ? snap.tension
      : typeof snap.threat === "number"
        ? normalizePercent(snap.threat)
        : prev.tension;

  const derivedEcology =
    typeof snap.ecology === "number"
      ? snap.ecology
      : typeof snap.corruption === "number"
        ? Math.max(0, 100 - normalizePercent(snap.corruption))
        : prev.ecology;

  const nextDepth =
    typeof snap.fractalDepth === "number"
      ? Math.max(1, Math.min(12, Math.round(snap.fractalDepth)))
      : prev.fractalDepth;

  return {
    ...prev,
    activeChamberId: nextChamberId,
    activeCharacter: nextCharacter,
    fractalDepth: nextDepth,
    tension: clamp(derivedTension, 0, 100),
    ecology: clamp(derivedEcology, 0, 100),
    lastSource: snap.source ?? prev.lastSource,
    teleCell: applyTeleCellSnapshot(prev.teleCell, snap.teleCell),
  };
}
export function selectChamberByIdState(
  state: CaveWorldState,
  chamberId: string
): CaveWorldState {
  const target = CAVE_CHAMBERS.find((c) => c.id === chamberId);
  if (!target) return state;
  return selectChamberState(state, target);
}
