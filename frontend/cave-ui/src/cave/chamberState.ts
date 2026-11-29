export type CaveCharacterId =
  | "trog"
  | "croman"
  | "achilles"
  | "odysseus"
  | "aeneas";

export type ChamberViewMode = "three" | "all";

export type WaveBand =
  | "d-wave"
  | "theta-wave"
  | "alpha-wave"
  | "beta-wave"
  | "gamma-wave"
  | "z-wave";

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
  status?: TeleCellStatus | string;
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
  waveBand: WaveBand;
  fractalDepth: number;
  tension: number;
  ecology: number;
  komodoAlert: number;
  goldenBoughClaimed: boolean;
  lastSource?: string;
  teleCell: TeleCellState;
}

export interface EngineTelemetrySnapshot {
  source?: string;
  character?: CaveCharacterId | string;
  chamberId?: string;
  waveBand?: WaveBand | string;
  fractalDepth?: number;
  tension?: number;
  ecology?: number;
  threat?: number;
  corruption?: number;
  komodoAlert?: number;
  goldenBoughClaimed?: boolean;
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

export function depthToWaveBand(depth: number): WaveBand {
  if (depth <= 2) return "d-wave";
  if (depth <= 3) return "theta-wave";
  if (depth <= 4) return "alpha-wave";
  if (depth <= 5) return "beta-wave";
  if (depth <= 6) return "gamma-wave";
  return "z-wave";
}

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

function isValidWaveBand(val: unknown): val is WaveBand {
  return (
    val === "d-wave" ||
    val === "theta-wave" ||
    val === "alpha-wave" ||
    val === "beta-wave" ||
    val === "gamma-wave" ||
    val === "z-wave"
  );
}

function isValidTeleCellStatus(val: unknown): val is TeleCellStatus {
  return (
    val === "nominal" ||
    val === "degraded" ||
    val === "link-lost" ||
    val === "unknown"
  );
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
  waveBand: "d-wave",
  fractalDepth: 2,
  tension: 20,
  ecology: 25,
  komodoAlert: 15,
  goldenBoughClaimed: false,
  teleCell: { ...initialTeleCellState },
};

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
    status: isValidTeleCellStatus(incoming.status)
      ? incoming.status
      : prevCell.status,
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
    waveBand: depthToWaveBand(fallback.defaultDepth),
  };
}

export function selectChamberState(
  prev: CaveWorldState,
  chamber: CaveChamberMeta
): CaveWorldState {
  const index = CAVE_CHAMBERS.findIndex((c) => c.id === chamber.id);
  const nextMode: ChamberViewMode =
    index >= 3 && prev.chamberMode === "three" ? "all" : prev.chamberMode;

  return {
    ...prev,
    chamberMode: nextMode,
    activeChamberId: chamber.id,
    activeCharacter: chamber.character,
    fractalDepth: chamber.defaultDepth,
    waveBand: depthToWaveBand(chamber.defaultDepth),
  };
}

export function stepChamberMetrics(
  prev: CaveWorldState,
  deltaTension: number,
  deltaEcology: number
): CaveWorldState {
  const nextTension = clamp(prev.tension + deltaTension, 0, 100);
  const nextEcology = clamp(prev.ecology + deltaEcology, 0, 100);
  const nextKomodoAlert = clamp(
    Math.round(nextTension * 0.75 + (prev.fractalDepth - 2) * 5),
    0,
    100
  );

  return {
    ...prev,
    tension: nextTension,
    ecology: nextEcology,
    komodoAlert: nextKomodoAlert,
  };
}

export function applyEngineSnapshot(
  prev: CaveWorldState,
  snap: EngineTelemetrySnapshot
): CaveWorldState {
  const matchedIndex = snap.chamberId
    ? CAVE_CHAMBERS.findIndex((c) => c.id === snap.chamberId)
    : -1;
  const matchedChamber =
    matchedIndex >= 0 ? CAVE_CHAMBERS[matchedIndex] : undefined;

  const nextCharacter: CaveCharacterId = isValidCharacter(snap.character)
    ? snap.character
    : matchedChamber?.character ?? prev.activeCharacter;

  const nextChamberId = matchedChamber?.id ?? prev.activeChamberId;
  const nextChamberMode: ChamberViewMode =
    matchedIndex >= 3 && prev.chamberMode === "three" ? "all" : prev.chamberMode;

  const rawTension =
    typeof snap.tension === "number"
      ? snap.tension
      : typeof snap.threat === "number"
        ? snap.threat
        : undefined;
  const nextTension =
    typeof rawTension === "number"
      ? normalizePercent(rawTension)
      : prev.tension;

  const rawEcology =
    typeof snap.ecology === "number"
      ? snap.ecology
      : typeof snap.corruption === "number"
        ? 100 - normalizePercent(snap.corruption)
        : undefined;
  const nextEcology =
    typeof rawEcology === "number"
      ? normalizePercent(rawEcology)
      : prev.ecology;

  const nextDepth =
    typeof snap.fractalDepth === "number"
      ? Math.max(1, Math.min(12, Math.round(snap.fractalDepth)))
      : matchedChamber?.defaultDepth ?? prev.fractalDepth;

  const nextWaveBand: WaveBand = isValidWaveBand(snap.waveBand)
    ? snap.waveBand
    : depthToWaveBand(nextDepth);

  const nextKomodoAlert =
    typeof snap.komodoAlert === "number"
      ? normalizePercent(snap.komodoAlert)
      : clamp(
          Math.round(nextTension * 0.75 + (nextDepth - 2) * 5),
          0,
          100
        );

  const nextGoldenBough =
    typeof snap.goldenBoughClaimed === "boolean"
      ? snap.goldenBoughClaimed
      : prev.goldenBoughClaimed;

  return {
    ...prev,
    chamberMode: nextChamberMode,
    activeChamberId: nextChamberId,
    activeCharacter: nextCharacter,
    fractalDepth: nextDepth,
    waveBand: nextWaveBand,
    tension: nextTension,
    ecology: nextEcology,
    komodoAlert: nextKomodoAlert,
    goldenBoughClaimed: nextGoldenBough,
    lastSource: snap.source ?? prev.lastSource,
    teleCell: applyTeleCellSnapshot(prev.teleCell, snap.teleCell),
  };
}