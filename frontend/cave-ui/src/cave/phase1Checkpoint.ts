import {
  CAVE_CHAMBERS,
  initialCaveState,
  type CaveCharacterId,
  type CaveWorldState,
  type ChamberViewMode,
  type TeleCellStatus,
  type WaveBand,
} from "./chamberState.ts";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createPhase1State,
  enterPhase1Cave,
  enterLevelOneEntrance,
  growFirstTeleTree,
  observeShadowWall,
  recoverFirstChamberRelic,
  readAncientTablet,
  createHallOfEchoesState,
  HALL_OF_ECHOES_FRAGMENT_IDS,
  type HallOfEchoFragmentId,
  type HallOfEchoesState,
  type Phase1State,
  type Phase1StepId,
  type TeleTreeBranch,
} from "./phase1Cave.ts";
import { syncPhase1ToChamberState } from "./phase1Sync.ts";
import {
  completeQuestForEvent,
  type QuestDefinition,
} from "../quests/questCatalog.ts";
import {
  loadQuestProgress,
  parseQuestProgress,
  type QuestProgressStorage,
} from "../quests/questProgress.ts";
import {
  isRecordForScenarioFixture,
  type ScenarioLearningRecord,
} from "../scenario/scenarioContracts.ts";
import { parseScenarioLearningRecord } from "../scenario/scenarioLearning.ts";

const STORAGE_KEY = "renzos-cave.phase1-checkpoint.v4";
const VERSION_3_STORAGE_KEY = "renzos-cave.phase1-checkpoint.v3";
const VERSION_2_STORAGE_KEY = "renzos-cave.phase1-checkpoint.v2";
const VERSION_1_STORAGE_KEY = "renzos-cave.phase1-checkpoint.v1";
const CHECKPOINT_VERSION = 4;
const DEFAULT_PLAYER_POSITION = { x: 0, z: 10.5 };
const PHASE1_STEPS: readonly Phase1StepId[] = [
  "landfall",
  "golden-bough",
  "cave-entrance",
  "shadow-wall",
  "first-tele-tree",
  "warm-waters",
  "level-one-entrance",
  "level-one-chamber",
];
const CHARACTERS: readonly CaveCharacterId[] = [
  "trog",
  "croman",
  "achilles",
  "odysseus",
  "aeneas",
];
const WAVE_BANDS: readonly WaveBand[] = [
  "d-wave",
  "theta-wave",
  "alpha-wave",
  "beta-wave",
  "gamma-wave",
  "z-wave",
];
const TELE_CELL_STATUSES: readonly TeleCellStatus[] = [
  "nominal",
  "degraded",
  "link-lost",
  "unknown",
];

export interface PlayerPosition {
  x: number;
  z: number;
}

export interface Phase1CheckpointSnapshot {
  phase1State: Phase1State;
  caveState: CaveWorldState;
  completedQuestIds: string[];
  playerPosition: PlayerPosition;
  xp: number;
  hallOfEchoes?: HallOfEchoesState;
  scenarioLearningRecord?: ScenarioLearningRecord | null;
}

export interface Phase1CheckpointLoad extends Phase1CheckpointSnapshot {
  hallOfEchoes: HallOfEchoesState;
  notice: string | null;
}

export interface Phase1CheckpointSaveOptions {
  completeScenarioQuestFromRecord?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isHallOfEchoFragmentId(
  value: unknown
): value is HallOfEchoFragmentId {
  return (
    typeof value === "string" &&
    HALL_OF_ECHOES_FRAGMENT_IDS.some((id) => id === value)
  );
}

function parseHallOfEchoesState(value: unknown): HallOfEchoesState | null {
  if (value === undefined) return createHallOfEchoesState();
  if (!isRecord(value) || !Array.isArray(value.recordedFragments)) return null;
  if (
    typeof value.civilizationFragmentII !== "boolean" ||
    typeof value.xpAwarded !== "boolean"
  ) {
    return null;
  }

  const recordedFragments: HallOfEchoFragmentId[] = [];
  for (const fragment of value.recordedFragments) {
    if (!isHallOfEchoFragmentId(fragment)) return null;
    recordedFragments.push(fragment);
  }

  if (
    new Set(recordedFragments).size !== recordedFragments.length ||
    recordedFragments.some(
      (fragment, index) => HALL_OF_ECHOES_FRAGMENT_IDS[index] !== fragment
    )
  ) {
    return null;
  }
  const allFragmentsRecorded = HALL_OF_ECHOES_FRAGMENT_IDS.every((fragment) =>
    recordedFragments.includes(fragment)
  );
  if (
    value.civilizationFragmentII !== allFragmentsRecorded ||
    value.xpAwarded !== value.civilizationFragmentII
  ) {
    return null;
  }

  return {
    recordedFragments,
    civilizationFragmentII: value.civilizationFragmentII,
    xpAwarded: value.xpAwarded,
  };
}

function isPercent(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= 100;
}

function parseBranch(value: unknown): TeleTreeBranch | null {
  if (!isRecord(value)) return null;
  const {
    id,
    title,
    relic,
    insight,
    chain,
    source,
    scenarioId,
    reflectionId,
    patternRef,
    createdAt,
    unlocked,
    reflectionCompleted,
    hallPatternCompleted,
  } = value;
  const hasProvenance =
    source !== undefined ||
    scenarioId !== undefined ||
    reflectionId !== undefined ||
    patternRef !== undefined ||
    createdAt !== undefined ||
    unlocked !== undefined ||
    reflectionCompleted !== undefined ||
    hallPatternCompleted !== undefined;
  if (
    typeof id !== "string" ||
    id.trim().length === 0 ||
    typeof title !== "string" ||
    title.trim().length === 0 ||
    typeof relic !== "string" ||
    relic.trim().length === 0 ||
    typeof insight !== "string" ||
    insight.trim().length === 0 ||
    !Array.isArray(chain) ||
    chain.length !== 3 ||
    chain[0] !== "Observation" ||
    chain[1] !== "Shadow" ||
    chain[2] !== "Belief" ||
    (hasProvenance &&
      (source !== "scenario-event" ||
        (scenarioId !== undefined &&
          (typeof scenarioId !== "string" ||
            !/^evt-[a-z0-9][a-z0-9-]{2,63}$/.test(scenarioId))) ||
        (reflectionId !== undefined &&
          (typeof reflectionId !== "string" ||
            !/^[a-z0-9][a-z0-9-]{1,63}$/.test(reflectionId))) ||
        (patternRef !== undefined &&
          (typeof patternRef !== "string" ||
            !/^[a-z0-9][a-z0-9._-]{1,63}$/.test(patternRef))) ||
        (createdAt !== undefined &&
          (typeof createdAt !== "string" ||
            !Number.isFinite(Date.parse(createdAt)))) ||
        (unlocked !== undefined && typeof unlocked !== "boolean") ||
        (reflectionCompleted !== undefined &&
          typeof reflectionCompleted !== "boolean") ||
        (hallPatternCompleted !== undefined &&
          typeof hallPatternCompleted !== "boolean"))) ||
    (id === "reflection" &&
      (source !== "scenario-event" ||
        unlocked !== true ||
        reflectionCompleted !== true ||
        hallPatternCompleted !== true))
  ) {
    return null;
  }
  return {
    id: id.trim(),
    title: title.trim(),
    relic: relic.trim(),
    insight: insight.trim(),
    chain: ["Observation", "Shadow", "Belief"],
    ...(hasProvenance
      ? {
          source: "scenario-event" as const,
          ...(typeof scenarioId === "string"
            ? { scenarioId: scenarioId.trim() }
            : {}),
          ...(typeof reflectionId === "string"
            ? { reflectionId: reflectionId.trim() }
            : {}),
          ...(typeof patternRef === "string"
            ? { patternRef: patternRef.trim() }
            : {}),
          ...(typeof createdAt === "string" ? { createdAt } : {}),
          ...(typeof unlocked === "boolean" ? { unlocked } : {}),
          ...(typeof reflectionCompleted === "boolean"
            ? { reflectionCompleted }
            : {}),
          ...(typeof hallPatternCompleted === "boolean"
            ? { hallPatternCompleted }
            : {}),
        }
      : {}),
  };
}

function parsePhase1State(value: unknown): Phase1State | null {
  if (!isRecord(value)) return null;
  const {
    step,
    hasLanded,
    hasGoldenBough,
    caveUnlocked,
    enteredCave,
    shadowWallObserved,
    shadowWallChallengeCompleted,
    teleTreeBranches,
    ancientTabletRead,
    enteredLevelOne,
    firstChamberRelicRecovered: storedFirstChamberRelicRecovered,
  } = value;
  const firstChamberRelicRecovered =
    storedFirstChamberRelicRecovered === undefined
      ? false
      : storedFirstChamberRelicRecovered;

  if (
    typeof step !== "string" ||
    !PHASE1_STEPS.includes(step as Phase1StepId) ||
    hasLanded !== true ||
    typeof hasGoldenBough !== "boolean" ||
    typeof caveUnlocked !== "boolean" ||
    typeof enteredCave !== "boolean" ||
    typeof shadowWallObserved !== "boolean" ||
    typeof shadowWallChallengeCompleted !== "boolean" ||
    typeof ancientTabletRead !== "boolean" ||
    typeof enteredLevelOne !== "boolean" ||
    typeof firstChamberRelicRecovered !== "boolean" ||
    !Array.isArray(teleTreeBranches)
  ) {
    return null;
  }

  const parsedBranches = teleTreeBranches.map(parseBranch);
  const branches = parsedBranches.filter(
    (branch): branch is TeleTreeBranch => branch !== null
  );
  const parsedStep = step as Phase1StepId;
  const expectedStep = firstChamberRelicRecovered
    ? "level-one-chamber"
    : enteredLevelOne
      ? "level-one-entrance"
      : ancientTabletRead
        ? "warm-waters"
        : branches.length > 0
          ? "first-tele-tree"
          : shadowWallObserved
            ? "shadow-wall"
            : enteredCave
              ? "cave-entrance"
              : hasGoldenBough
                ? "golden-bough"
                : "landfall";
  if (
    branches.length !== parsedBranches.length ||
    new Set(branches.map((branch) => branch?.id)).size !== branches.length ||
    parsedStep !== expectedStep ||
    caveUnlocked !== hasGoldenBough ||
    (enteredCave && !hasGoldenBough) ||
    (shadowWallObserved && !enteredCave) ||
    (shadowWallChallengeCompleted && !shadowWallObserved) ||
    (branches.length > 0 && !shadowWallChallengeCompleted) ||
    (ancientTabletRead && branches.length === 0) ||
    (enteredLevelOne && !ancientTabletRead) ||
    (firstChamberRelicRecovered && !enteredLevelOne)
  ) {
    return null;
  }

  return {
    step: step as Phase1StepId,
    hasLanded: true,
    hasGoldenBough,
    caveUnlocked,
    enteredCave,
    shadowWallObserved,
    shadowWallChallengeCompleted,
    teleTreeBranches: branches,
    ancientTabletRead,
    enteredLevelOne,
    firstChamberRelicRecovered,
  };
}

function parseCaveWorldState(value: unknown): CaveWorldState | null {
  if (!isRecord(value) || !isRecord(value.teleCell)) return null;
  const { teleCell } = value;
  const chamber = CAVE_CHAMBERS.find(
    (candidate) => candidate.id === value.activeChamberId
  );
  const validChamberMode =
    value.chamberMode === "three" || value.chamberMode === "all";
  const validWaveBand = WAVE_BANDS.includes(value.waveBand as WaveBand);
  if (
    !chamber ||
    !CHARACTERS.includes(value.activeCharacter as CaveCharacterId) ||
    !validChamberMode ||
    !validWaveBand ||
    !isFiniteNumber(value.fractalDepth) ||
    value.fractalDepth < 1 ||
    value.fractalDepth > 12 ||
    !isPercent(value.tension) ||
    !isPercent(value.ecology) ||
    !isPercent(value.komodoAlert) ||
    typeof value.goldenBoughClaimed !== "boolean" ||
    (value.lastSource !== undefined && typeof value.lastSource !== "string") ||
    !isPercent(teleCell.signalStrength) ||
    !isPercent(teleCell.coherence) ||
    !TELE_CELL_STATUSES.includes(teleCell.status as TeleCellStatus) ||
    (teleCell.cellId !== undefined && typeof teleCell.cellId !== "string") ||
    (teleCell.tick !== undefined && !isFiniteNumber(teleCell.tick)) ||
    (teleCell.updatedAt !== undefined &&
      typeof teleCell.updatedAt !== "string")
  ) {
    return null;
  }

  return {
    activeChamberId: chamber.id,
    activeCharacter: value.activeCharacter as CaveCharacterId,
    chamberMode: value.chamberMode as ChamberViewMode,
    waveBand: value.waveBand as WaveBand,
    fractalDepth: value.fractalDepth,
    tension: value.tension,
    ecology: value.ecology,
    komodoAlert: value.komodoAlert,
    goldenBoughClaimed: value.goldenBoughClaimed,
    lastSource: value.lastSource as string | undefined,
    teleCell: {
      cellId: teleCell.cellId as string | undefined,
      signalStrength: teleCell.signalStrength,
      coherence: teleCell.coherence,
      tick: teleCell.tick as number | undefined,
      status: teleCell.status as TeleCellStatus,
      updatedAt: teleCell.updatedAt as string | undefined,
    },
  };
}

function parsePlayerPosition(value: unknown): PlayerPosition | null {
  if (!isRecord(value) || !isFiniteNumber(value.x) || !isFiniteNumber(value.z)) {
    return null;
  }
  return { x: value.x, z: value.z };
}

function getPhase1Xp(state: Phase1State): number {
  return (
    (state.hasGoldenBough ? 50 : 0) +
    (state.enteredCave ? 50 : 0) +
    (state.shadowWallObserved ? 50 : 0) +
    (state.shadowWallChallengeCompleted ? 100 : 0) +
    (state.teleTreeBranches.length > 0 ? 100 : 0) +
    (state.teleTreeBranches.some((branch) => branch.id === "reflection")
      ? 50
      : 0) +
    (state.firstChamberRelicRecovered ? 100 : 0)
  );
}

function advancePhaseFromQuestProgress(
  phase1State: Phase1State,
  completedQuestIds: readonly string[]
): Phase1State {
  const completed = new Set(completedQuestIds);
  let state = phase1State;

  if (completed.has("golden-bough") && !state.hasGoldenBough) {
    state = claimPhase1GoldenBough(state);
  }
  if (completed.has("shadow-wall") && state.teleTreeBranches.length === 0) {
    if (!state.hasGoldenBough) state = claimPhase1GoldenBough(state);
    if (!state.enteredCave) state = enterPhase1Cave(state).state;
    if (!state.shadowWallObserved) state = observeShadowWall(state).state;
    if (!state.shadowWallChallengeCompleted) {
      state = completeShadowWallChallenge(state).state;
    }
    state = growFirstTeleTree(state).state;
  }
  if (completed.has("warm-waters") && !state.ancientTabletRead) {
    if (state.teleTreeBranches.length === 0) {
      if (!state.hasGoldenBough) state = claimPhase1GoldenBough(state);
      if (!state.enteredCave) state = enterPhase1Cave(state).state;
      if (!state.shadowWallObserved) state = observeShadowWall(state).state;
      if (!state.shadowWallChallengeCompleted) {
        state = completeShadowWallChallenge(state).state;
      }
      state = growFirstTeleTree(state).state;
    }
    state = readAncientTablet(state).state;
  }
  if (
    completed.has("first-chamber-relic") &&
    !state.firstChamberRelicRecovered
  ) {
    if (!state.enteredLevelOne) {
      state = enterLevelOneEntrance(state).state;
    }
    state = recoverFirstChamberRelic(state).state;
  }
  return state;
}

function addQuestProgressFromPhase(
  phase1State: Phase1State,
  completedQuestIds: readonly string[],
  quests: readonly QuestDefinition[],
  scenarioLearningRecord: ScenarioLearningRecord | null,
  completeScenarioQuestFromRecord = true
): string[] {
  let ids = [...completedQuestIds];
  const recordEvent = (event: string) => {
    ids = completeQuestForEvent(quests, ids, event).completedIds;
  };
  if (phase1State.hasGoldenBough) recordEvent("golden-bough-claimed");
  if (phase1State.teleTreeBranches.length > 0) {
    recordEvent("first-tele-tree-grown");
  }
  if (phase1State.ancientTabletRead) recordEvent("ancient-tablet-read");
  if (phase1State.firstChamberRelicRecovered) {
    recordEvent("first-chamber-relic-recovered");
  }
  if (
    completeScenarioQuestFromRecord &&
    isRecordForScenarioFixture(scenarioLearningRecord)
  ) {
    recordEvent("scenario-reflection-saved");
  }
  if (phase1State.teleTreeBranches.some((branch) => branch.id === "reflection")) {
    recordEvent("reflection-branch-grown");
  }
  return ids;
}

function combineNotices(notices: Array<string | null | undefined>): string | null {
  const messages = notices.filter((notice): notice is string => Boolean(notice));
  return messages.length > 0 ? messages.join(" ") : null;
}

function restoreLegacyProgress(
  storage: QuestProgressStorage | null,
  quests: readonly QuestDefinition[],
  checkpointNotice?: string
): Phase1CheckpointLoad {
  const questProgress = loadQuestProgress(storage, quests);
  const phase1State = advancePhaseFromQuestProgress(
    createPhase1State(),
    questProgress.completedQuestIds
  );
  const completedQuestIds = addQuestProgressFromPhase(
    phase1State,
    questProgress.completedQuestIds,
    quests,
    null
  );
  return {
    phase1State,
    caveState: syncPhase1ToChamberState(
      { ...initialCaveState, goldenBoughClaimed: phase1State.hasGoldenBough },
      phase1State
    ),
    completedQuestIds,
    playerPosition: { ...DEFAULT_PLAYER_POSITION },
    xp: getPhase1Xp(phase1State),
    hallOfEchoes: createHallOfEchoesState(),
    scenarioLearningRecord: null,
    notice: combineNotices([checkpointNotice, questProgress.notice]),
  };
}

export function loadPhase1Checkpoint(
  storage: QuestProgressStorage | null,
  quests: readonly QuestDefinition[]
): Phase1CheckpointLoad {
  if (!storage) {
    return restoreLegacyProgress(
      null,
      quests,
      "Browser storage is unavailable; the Cave checkpoint cannot be restored."
    );
  }

  try {
    const serialized =
      storage.getItem(STORAGE_KEY) ??
      storage.getItem(VERSION_3_STORAGE_KEY) ??
      storage.getItem(VERSION_2_STORAGE_KEY) ??
      storage.getItem(VERSION_1_STORAGE_KEY);
    if (serialized === null) {
      return restoreLegacyProgress(storage, quests);
    }

    const document: unknown = JSON.parse(serialized);
    if (
      !isRecord(document) ||
      (document.version !== 1 &&
        document.version !== 2 &&
        document.version !== 3 &&
        document.version !== CHECKPOINT_VERSION)
    ) {
      throw new Error("the checkpoint version is unsupported");
    }

    const phase1State = parsePhase1State(document.phase1State);
    const caveState = parseCaveWorldState(document.caveState);
    const playerPosition = parsePlayerPosition(document.playerPosition);
    const parsedHallOfEchoes = parseHallOfEchoesState(
      document.hallOfEchoes
    );
    const hallOfEchoes =
      parsedHallOfEchoes ?? createHallOfEchoesState();
    const rawScenarioLearningRecord = document.scenarioLearningRecord;
    const scenarioLearningRecord =
      rawScenarioLearningRecord === undefined ||
      rawScenarioLearningRecord === null
        ? null
        : parseScenarioLearningRecord(rawScenarioLearningRecord);
    const invalidScenarioLearningRecord =
      rawScenarioLearningRecord !== undefined &&
      rawScenarioLearningRecord !== null &&
      scenarioLearningRecord === null;
    let xp: number | null = null;
    if (document.xp === undefined && phase1State) {
      xp = getPhase1Xp(phase1State);
    } else if (
      typeof document.xp === "number" &&
      Number.isSafeInteger(document.xp) &&
      document.xp >= 0
    ) {
      xp = document.xp;
    }
    const parsedQuestProgress = parseQuestProgress(
      document.completedQuestIds,
      quests
    );
    if (
      !phase1State ||
      !caveState ||
      !playerPosition ||
      xp === null
    ) {
      throw new Error("the checkpoint contains invalid Cave state");
    }

    const scenarioBranch = phase1State.teleTreeBranches.find(
      (branch) => branch.id === "reflection"
    );
    const validScenarioBranch =
      scenarioBranch !== undefined &&
      phase1State.teleTreeBranches.some(
        (branch) => branch.id === "root-belief-branch"
      ) &&
      isRecordForScenarioFixture(scenarioLearningRecord) &&
      hallOfEchoes.recordedFragments.includes("pattern") &&
      scenarioBranch.source === "scenario-event" &&
      (scenarioBranch.scenarioId === undefined ||
        scenarioBranch.scenarioId === scenarioLearningRecord.eventId) &&
      (scenarioBranch.reflectionId === undefined ||
        scenarioBranch.reflectionId === scenarioLearningRecord.promptId) &&
      (scenarioBranch.patternRef === undefined ||
        scenarioBranch.patternRef === "hall-of-echoes.pattern") &&
      scenarioBranch.unlocked === true &&
      scenarioBranch.reflectionCompleted === true &&
      scenarioBranch.hallPatternCompleted === true;
    const invalidScenarioBranch =
      scenarioBranch !== undefined && !validScenarioBranch;
    const restoredPhase1State =
      invalidScenarioBranch && phase1State
        ? {
            ...phase1State,
            teleTreeBranches: phase1State.teleTreeBranches.filter(
              (branch) => branch.id !== "reflection"
            ),
          }
        : phase1State;
    const questProgress = invalidScenarioLearningRecord || invalidScenarioBranch
      ? {
          ...parsedQuestProgress,
          completedQuestIds: parsedQuestProgress.completedQuestIds.filter(
            (id) =>
              id !== "scenario-evidence-review" && id !== "reflection-branch"
          ),
        }
      : parsedQuestProgress;
    const advancedPhase1State = advancePhaseFromQuestProgress(
      restoredPhase1State,
      questProgress.completedQuestIds
    );
    const completedQuestIds = addQuestProgressFromPhase(
      advancedPhase1State,
      questProgress.completedQuestIds,
      quests,
      invalidScenarioLearningRecord ? null : scenarioLearningRecord,
      false
    );
    const synchronizedCaveState = syncPhase1ToChamberState(
      {
        ...caveState,
        goldenBoughClaimed: advancedPhase1State.hasGoldenBough,
      },
      advancedPhase1State
    );

    return {
      phase1State: advancedPhase1State,
      caveState: synchronizedCaveState,
      completedQuestIds,
      playerPosition,
      xp:
        invalidScenarioBranch && xp >= 50
          ? xp - 50
          : xp,
      hallOfEchoes,
      scenarioLearningRecord: invalidScenarioLearningRecord
        ? null
        : scenarioLearningRecord,
      notice: combineNotices([
        questProgress.notice,
        invalidScenarioLearningRecord
          ? "Saved scenario learning record was invalid; scenario progress was reset."
          : null,
        invalidScenarioBranch
          ? "Saved Reflection Branch prerequisites were invalid; the branch was removed."
          : null,
        parsedHallOfEchoes
          ? null
          : "Saved Hall of Echoes state was invalid; Hall progress was reset.",
      ]),
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return restoreLegacyProgress(
      storage,
      quests,
      `Saved Cave checkpoint could not be loaded: ${detail}. Valid quest progress was restored instead.`
    );
  }
}

export function savePhase1Checkpoint(
  storage: QuestProgressStorage | null,
  checkpoint: Phase1CheckpointSnapshot,
  quests: readonly QuestDefinition[],
  options: Phase1CheckpointSaveOptions = {}
): string | null {
  if (!storage) {
    return "Browser storage is unavailable; the Cave checkpoint will not persist.";
  }

  const phase1State = parsePhase1State(checkpoint.phase1State);
  const caveState = parseCaveWorldState(checkpoint.caveState);
  const playerPosition = parsePlayerPosition(checkpoint.playerPosition);
  const hallOfEchoes = parseHallOfEchoesState(checkpoint.hallOfEchoes);
  const scenarioLearningRecord =
    checkpoint.scenarioLearningRecord == null
      ? null
      : parseScenarioLearningRecord(checkpoint.scenarioLearningRecord);
  const questProgress = parseQuestProgress(
    checkpoint.completedQuestIds,
    quests
  );
  if (
    !phase1State ||
    !caveState ||
    !playerPosition ||
    !hallOfEchoes ||
    (checkpoint.scenarioLearningRecord != null &&
      !scenarioLearningRecord) ||
    !Number.isSafeInteger(checkpoint.xp) ||
    checkpoint.xp < 0
  ) {
    return "Cave checkpoint could not be saved because its state is invalid.";
  }

  const reflectionBranch = phase1State.teleTreeBranches.find(
    (branch) => branch.id === "reflection"
  );
  if (
    reflectionBranch &&
    (!phase1State.teleTreeBranches.some(
      (branch) => branch.id === "root-belief-branch"
    ) ||
      !isRecordForScenarioFixture(scenarioLearningRecord) ||
      !hallOfEchoes.recordedFragments.includes("pattern") ||
      reflectionBranch.source !== "scenario-event" ||
      (reflectionBranch.scenarioId !== undefined &&
        reflectionBranch.scenarioId !== scenarioLearningRecord.eventId) ||
      (reflectionBranch.reflectionId !== undefined &&
        reflectionBranch.reflectionId !== scenarioLearningRecord.promptId) ||
      (reflectionBranch.patternRef !== undefined &&
        reflectionBranch.patternRef !== "hall-of-echoes.pattern") ||
      reflectionBranch.unlocked !== true ||
      reflectionBranch.reflectionCompleted !== true ||
      reflectionBranch.hallPatternCompleted !== true)
  ) {
    return "Cave checkpoint could not be saved because Reflection Branch prerequisites are missing.";
  }

  const advancedPhase1State = advancePhaseFromQuestProgress(
    phase1State,
    questProgress.completedQuestIds
  );
  const completedQuestIds = addQuestProgressFromPhase(
    advancedPhase1State,
    questProgress.completedQuestIds,
    quests,
    scenarioLearningRecord,
    options.completeScenarioQuestFromRecord ?? true
  );
  const synchronizedCaveState = syncPhase1ToChamberState(
    {
      ...caveState,
      goldenBoughClaimed: advancedPhase1State.hasGoldenBough,
    },
    advancedPhase1State
  );

  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: CHECKPOINT_VERSION,
        phase1State: advancedPhase1State,
        caveState: synchronizedCaveState,
        completedQuestIds,
        playerPosition,
        xp: checkpoint.xp,
        hallOfEchoes,
        scenarioLearningRecord,
      })
    );
    return questProgress.notice;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return `Cave checkpoint could not be saved: ${detail}`;
  }
}
