import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "./course/tracks";
import {
  CAVE_CHAMBERS,
  applyEngineSnapshot,
  getVisibleChambers,
  selectChamberState,
  setChamberModeState,
  stepChamberMetrics,
} from "./cave/chamberState";
import type { CaveChamberMeta, CaveWorldState } from "./cave/chamberState";
import {
  type Phase1State,
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  enterLevelOneEntrance,
  enterPhase1Cave,
  growFirstTeleTree,
  growTeleTreeBranch,
  isPhase2Unlocked,
  observeShadowWall,
  recoverFirstChamberRelic,
  readAncientTablet,
  recordHallOfEchoFragment,
  createHallOfEchoesState,
  type HallOfEchoesState,
} from "./cave/phase1Cave";
import {
  loadPhase1Checkpoint,
  savePhase1Checkpoint,
  type Phase1CheckpointSnapshot,
  type PlayerPosition,
} from "./cave/phase1Checkpoint";
import { syncPhase1ToChamberState } from "./cave/phase1Sync";
import {
  CaveSceneViewport,
  type WorldInteractTarget,
} from "./cave/CaveSceneVeiwport";
import { RenzoverseTelemetryPanel } from "./cave/RenzoverseTelemetryPanel";
import { ShadowWallChamber } from "./game/chambers";
import WarmWatersHub from "./components/WarmWatersHub";
import { QuestJournal } from "./components/QuestJournal";
import { AvatarComparison } from "./components/AvatarComparison";
import { HallOfEchoes } from "./components/HallOfEchoes";
import { ScenarioRoom } from "./components/ScenarioRoom";
import { quests } from "./quests/questDefinitions";
import { completeQuestForEvent } from "./quests/questCatalog";
import {
  getQuestProgressStorage,
  saveQuestProgress,
  type QuestProgressState,
  type QuestProgressStorage,
} from "./quests/questProgress";
import {
  caveReturnFixture,
  isRecordForScenarioFixture,
  scenarioEventFixture,
  type ScenarioLearningRecord,
} from "./scenario/scenarioContracts";
import {
  parseScenarioLearningRecord,
  type ScenarioReflectionSaveMode,
} from "./scenario/scenarioLearning";

const ANCIENT_TABLET_INSCRIPTION =
  "Before Atlantis came another kingdom. Before Lemuria came another memory. Before Hyperborea came another dream. The Cave remembers what the world forgets.";

function getCheckpointMessage(state: Phase1State): string {
  if (state.firstChamberRelicRecovered) {
    return "Checkpoint restored. The Resonance Shard and first chamber discovery are recorded.";
  }
  if (state.enteredLevelOne) {
    return "Checkpoint restored in the Level 1 Resonance Chamber. Find the glowing shard.";
  }
  if (state.ancientTabletRead) {
    return "Checkpoint restored. The First Civilization Fragment is recorded in your Quest Journal.";
  }
  if (state.teleTreeBranches.length > 0) {
    if (state.teleTreeBranches.some((branch) => branch.id === "reflection")) {
      return "Checkpoint restored. The Reflection Branch is recorded in the TELE-TREE.";
    }
    return "Checkpoint restored. The TELE-TREE is awake; continue into Warm Waters.";
  }
  if (state.shadowWallChallengeCompleted) {
    return "Checkpoint restored. The TELE-TREE seed is ready to awaken.";
  }
  if (state.shadowWallObserved) {
    return "Checkpoint restored at the Shadow Wall.";
  }
  if (state.enteredCave) {
    return "Checkpoint restored inside the Cave.";
  }
  if (state.hasGoldenBough) {
    return "Checkpoint restored. The Golden Bough is claimed; enter the Cave.";
  }
  return "Landfall made. Claim the Golden Bough to unlock the Cave gate.";
}

export default function Cockpit() {
  const questStorageRef = useRef<QuestProgressStorage | null>(
    getQuestProgressStorage()
  );
  const [restoredCheckpoint] = useState(() =>
    loadPhase1Checkpoint(questStorageRef.current, quests)
  );
  const [scenarioLearningRecord, setScenarioLearningRecord] =
    useState<ScenarioLearningRecord | null>(
      restoredCheckpoint.scenarioLearningRecord ?? null
    );
  const questProgressRef = useRef<QuestProgressState | null>(null);
  const [questProgress, setQuestProgress] = useState<QuestProgressState>(() => {
    const loaded = {
      completedQuestIds: restoredCheckpoint.completedQuestIds,
      notice: restoredCheckpoint.notice,
    };
    questProgressRef.current = loaded;
    return loaded;
  });
  const [xp, setXp] = useState(restoredCheckpoint.xp);
  const [activeTrackId, setActiveTrackId] = useState(tracks[0]?.id ?? "operator_bootcamp");
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [caveState, setCaveState] = useState<CaveWorldState>(
    restoredCheckpoint.caveState
  );
  const [phase1State, setPhase1State] = useState<Phase1State>(
    restoredCheckpoint.phase1State
  );
  const [hallOfEchoes, setHallOfEchoes] = useState<HallOfEchoesState>(
    restoredCheckpoint.hallOfEchoes ?? createHallOfEchoesState()
  );
  const [phase1Message, setPhase1Message] = useState<string>(() =>
    getCheckpointMessage(restoredCheckpoint.phase1State)
  );
  const [playerPosition, setPlayerPosition] = useState<PlayerPosition>(
    restoredCheckpoint.playerPosition
  );
  const playerPositionRef = useRef(restoredCheckpoint.playerPosition);
  const lastPlayerPositionUpdateRef = useRef(0);
  const [showWarmWaters, setShowWarmWaters] = useState(true);
  const [showShadowWallSlice, setShowShadowWallSlice] = useState(true);
  const [showCaveScene, setShowCaveScene] = useState(true);
  const [showAvatarComparison, setShowAvatarComparison] = useState(false);
  const [showAncientTablet, setShowAncientTablet] = useState(false);

  const checkpointRef = useRef<Phase1CheckpointSnapshot>({
    phase1State: restoredCheckpoint.phase1State,
    caveState: restoredCheckpoint.caveState,
    completedQuestIds: restoredCheckpoint.completedQuestIds,
    playerPosition: restoredCheckpoint.playerPosition,
    xp: restoredCheckpoint.xp,
    hallOfEchoes,
    scenarioLearningRecord,
  });
  checkpointRef.current = {
    phase1State,
    caveState,
    completedQuestIds: questProgress.completedQuestIds,
    playerPosition,
    xp,
    hallOfEchoes,
    scenarioLearningRecord,
  };

  const handlePlayerPositionChange = useCallback((position: PlayerPosition) => {
    playerPositionRef.current = position;
    const now = Date.now();
    if (now - lastPlayerPositionUpdateRef.current >= 1000) {
      lastPlayerPositionUpdateRef.current = now;
      setPlayerPosition(position);
    }
  }, []);

  useEffect(() => {
    const saveLatestPosition = () => {
      const notice = savePhase1Checkpoint(
        questStorageRef.current,
        {
          ...checkpointRef.current,
          playerPosition: playerPositionRef.current,
        },
        quests,
        { completeScenarioQuestFromRecord: false }
      );
      if (notice) {
        setQuestProgress((previous) => {
          if (previous.notice === notice) return previous;
          const next = { ...previous, notice };
          questProgressRef.current = next;
          return next;
        });
      }
    };
    window.addEventListener("pagehide", saveLatestPosition);
    return () => window.removeEventListener("pagehide", saveLatestPosition);
  }, []);

  useEffect(() => {
    const notice = savePhase1Checkpoint(
      questStorageRef.current,
      {
        phase1State,
        caveState,
        completedQuestIds: questProgress.completedQuestIds,
        playerPosition,
        xp,
        hallOfEchoes,
        scenarioLearningRecord,
      },
      quests,
      { completeScenarioQuestFromRecord: false }
    );
    if (notice) {
      setQuestProgress((previous) => {
        if (previous.notice === notice) return previous;
        const next = { ...previous, notice };
        questProgressRef.current = next;
        return next;
      });
    }
  }, [
    phase1State,
    caveState,
    questProgress.completedQuestIds,
    playerPosition,
    xp,
    hallOfEchoes,
    scenarioLearningRecord,
  ]);

  const visibleChambers = getVisibleChambers(caveState.chamberMode);
  const activeChamber: CaveChamberMeta | undefined =
    CAVE_CHAMBERS.find((c) => c.id === caveState.activeChamberId) ??
    visibleChambers[0] ??
    CAVE_CHAMBERS[0];

  const track = tracks.find((t) => t.id === activeTrackId) ?? tracks[0];
  const modules = track?.modules ?? [];
  const modIndex = modules.length ? Math.min(activeModuleIndex, modules.length - 1) : 0;
  const currentModule = modules[modIndex];
  const level = Math.floor(xp / 500) + 1;

  const teleTreeLevel = phase1State.teleTreeBranches.length;
  const phase2Ready = isPhase2Unlocked(teleTreeLevel);
  const teleTreeRootExists = phase1State.teleTreeBranches.some(
    (branch) => branch.id === "root-belief-branch"
  );
  const scenarioReviewCompleted =
    questProgress.completedQuestIds.includes("scenario-evidence-review") &&
    isRecordForScenarioFixture(scenarioLearningRecord);
  const reflectionBranchGrown = phase1State.teleTreeBranches.some(
    (branch) => branch.id === "reflection"
  );
  const hallPatternRecorded =
    hallOfEchoes.recordedFragments.includes("pattern");
  const canGrowReflectionBranch =
    teleTreeRootExists &&
    scenarioReviewCompleted &&
    hallPatternRecorded &&
    !reflectionBranchGrown;
  const reflectionBranchBlockReason = reflectionBranchGrown
    ? null
    : !teleTreeRootExists
      ? "Grow the Phase 1 TELE-TREE root before starting this extension."
      : !scenarioReviewCompleted
        ? "Complete the fictional evidence check and save your reflection first."
        : !hallPatternRecorded
          ? "Complete Pattern Echo in the Hall of Echoes first."
          : null;

  const handleQuestEvent = useCallback((event: string) => {
    const current = questProgressRef.current;
    if (!current) return;

    const result = completeQuestForEvent(
      quests,
      current.completedQuestIds,
      event
    );
    if (!result.newlyCompleted) return;

    const next: QuestProgressState = {
      completedQuestIds: result.completedIds,
      notice: saveQuestProgress(
        questStorageRef.current,
        result.completedIds
      ),
    };
    questProgressRef.current = next;
    setQuestProgress(next);
  }, []);

  const handleRecordObservation = useCallback(() => {
    const result = recordHallOfEchoFragment(hallOfEchoes, "observation");
    if (!result.newlyRecorded) return;

    setHallOfEchoes(result.state);
    setPhase1Message("Echo Fragment I recorded — 1/3 Echo Fragments.");
    if (result.xpReward > 0) {
      setXp((previous) => previous + result.xpReward);
    }
  }, [hallOfEchoes]);

  const handleRecordMemory = useCallback(() => {
    const result = recordHallOfEchoFragment(hallOfEchoes, "memory");
    if (!result.newlyRecorded) return;

    setHallOfEchoes(result.state);
    setPhase1Message("Echo Fragment II recorded — 2/3 Echo Fragments.");
    if (result.xpReward > 0) {
      setXp((previous) => previous + result.xpReward);
    }
  }, [hallOfEchoes]);

  const handleRecordPattern = useCallback(() => {
    const result = recordHallOfEchoFragment(hallOfEchoes, "pattern");
    if (!result.newlyRecorded) return;

    setHallOfEchoes(result.state);
    setPhase1Message("Echo Fragment III recorded — 3/3 Echo Fragments.");
    if (result.xpReward > 0) {
      setXp((previous) => previous + result.xpReward);
    }
  }, [hallOfEchoes]);

  const handleSaveScenarioReflection = useCallback(
    (
      selectedClaimId: string,
      reflection: string,
      mode: ScenarioReflectionSaveMode = "complete-quest"
    ): boolean => {
      const current = questProgressRef.current;
      const candidateId = caveReturnFixture.cave_guidance.quest_candidate_id;
      const candidateQuest = quests.find((quest) => quest.id === candidateId);
      const completesQuest = mode === "complete-quest";
      const expectedClaim = scenarioEventFixture.claims.find(
        (claim) =>
          claim.claim_id === selectedClaimId &&
          claim.category === "unverified_claim"
      );
      if (
        !current ||
        (completesQuest &&
          (!candidateQuest ||
            candidateQuest.implementation !== "playable" ||
            !candidateQuest.completionEvent)) ||
        !expectedClaim ||
        !phase1State.teleTreeBranches.some(
          (branch) => branch.id === "root-belief-branch"
        ) ||
        !reflection.trim() ||
        reflection.trim().length > 2000
      ) {
        setPhase1Message(
          "Reflection was not recorded: the local scenario, evidence, quest, or Phase 1 prerequisites are invalid."
        );
        return false;
      }

      const record = parseScenarioLearningRecord({
        schemaVersion: "1.0.0",
        eventId: scenarioEventFixture.event_id,
        questId: candidateId,
        selectedClaimId,
        promptId: caveReturnFixture.cave_guidance.reflection_prompt.prompt_id,
        savedAt: new Date().toISOString(),
        reflection,
      });
      if (!isRecordForScenarioFixture(record)) {
        setPhase1Message("Reflection was not recorded because its evidence link is invalid.");
        return false;
      }

      const completion =
        completesQuest && candidateQuest?.completionEvent
          ? completeQuestForEvent(
              quests,
              current.completedQuestIds,
              candidateQuest.completionEvent
            )
          : undefined;
      const alreadyCompleted = current.completedQuestIds.includes(candidateId);
      if (
        completesQuest &&
        !completion?.newlyCompleted &&
        !alreadyCompleted
      ) {
        setPhase1Message(
          "Reflection was not recorded because the Scenario Evidence Review quest is still locked."
        );
        return false;
      }
      const completedQuestIds = completion?.newlyCompleted
        ? completion.completedIds
        : current.completedQuestIds;
      const saveNotice = savePhase1Checkpoint(
        questStorageRef.current,
        {
          phase1State,
          caveState,
          completedQuestIds,
          playerPosition,
          xp,
          hallOfEchoes,
          scenarioLearningRecord: record,
        },
        quests,
        { completeScenarioQuestFromRecord: completesQuest }
      );
      if (saveNotice) {
        setPhase1Message(saveNotice);
        return false;
      }

      setScenarioLearningRecord(record);
      if (completion?.newlyCompleted) {
        const next: QuestProgressState = {
          completedQuestIds,
          notice: saveQuestProgress(
            questStorageRef.current,
            completedQuestIds
          ),
        };
        questProgressRef.current = next;
        setQuestProgress(next);
      }
      setPhase1Message(
        completesQuest
          ? "Scenario reflection saved to the local Cave checkpoint. The simulation fixtures receive no player-written text."
          : "Scenario reflection saved to the local Cave checkpoint. This review did not advance XP, quest, Hall, or TELE-TREE state."
      );
      return true;
    },
    [caveState, hallOfEchoes, phase1State, playerPosition, xp]
  );

  const handleGrowReflectionBranch = useCallback((): boolean => {
    const record = isRecordForScenarioFixture(scenarioLearningRecord)
      ? scenarioLearningRecord
      : null;
    const rootExists = phase1State.teleTreeBranches.some(
      (branch) => branch.id === "root-belief-branch"
    );
    const reflectionCompleted =
      record !== null &&
      questProgress.completedQuestIds.includes("scenario-evidence-review");
    const hallPatternRecorded =
      hallOfEchoes.recordedFragments.includes("pattern");
    const result = growTeleTreeBranch(
      phase1State,
      {
        branchId: "reflection",
        source: "scenario-event",
        scenarioId: scenarioEventFixture.event_id,
        reflectionId: caveReturnFixture.cave_guidance.reflection_prompt.prompt_id,
        patternRef: "hall-of-echoes.pattern",
        createdAt: new Date().toISOString(),
      },
      { reflectionCompleted, hallPatternRecorded }
    );
    if (!result.success) {
      const messages = {
        ROOT_NOT_UNLOCKED: "Grow the Phase 1 TELE-TREE root before adding a branch.",
        REFLECTION_NOT_COMPLETE: "Save the Scenario Evidence Review reflection first.",
        PATTERN_NOT_RECORDED: "Record the Hall of Echoes Pattern Fragment first.",
        BRANCH_ALREADY_EXISTS: "The Reflection Branch is already part of the TELE-TREE.",
        INVALID_REQUEST: "The Reflection Branch request is invalid.",
      } as const;
      setPhase1Message(
        result.reason
          ? messages[result.reason]
          : "Reflection Branch growth was blocked."
      );
      return false;
    }

    if (!result.newlyCreated) {
      handleQuestEvent("reflection-branch-grown");
      setPhase1Message("The Reflection Branch is already part of the TELE-TREE.");
      return true;
    }

    const nextXp = xp + 50;
    const nextCaveState = syncPhase1ToChamberState(caveState, result.state);
    const saveNotice = savePhase1Checkpoint(
      questStorageRef.current,
      {
        phase1State: result.state,
        caveState: nextCaveState,
        completedQuestIds: questProgress.completedQuestIds,
        playerPosition,
        xp: nextXp,
        hallOfEchoes,
        scenarioLearningRecord,
      },
      quests
    );
    if (saveNotice) {
      setPhase1Message(saveNotice);
      return false;
    }

    setPhase1State(result.state);
    setCaveState(nextCaveState);
    setXp(nextXp);
    setPhase1Message(
      "Reflection Branch grown. Evidence, uncertainty, and the Hall Pattern are recorded in the TELE-TREE."
    );
    handleQuestEvent("reflection-branch-grown");
    return true;
  }, [
    caveState,
    hallOfEchoes,
    handleQuestEvent,
    phase1State,
    playerPosition,
    questProgress.completedQuestIds,
    scenarioLearningRecord,
    xp,
  ]);

  const applyPhase1Transition = useCallback((
    nextPhase1: Phase1State,
    message: string,
    xpReward = 0,
    didAdvance = true,
    questEvent?: string
  ) => {
    setPhase1State(nextPhase1);
    setPhase1Message(message);
    if (didAdvance) {
      setCaveState((prev) => syncPhase1ToChamberState(prev, nextPhase1));
      if (xpReward > 0) {
        setXp((prev) => prev + xpReward);
      }
      if (questEvent) {
        handleQuestEvent(questEvent);
      }
    }
  }, [handleQuestEvent]);

  function handleClaimGoldenBough() {
    const next = claimPhase1GoldenBough(phase1State);
    const newlyClaimed = !phase1State.hasGoldenBough;
    applyPhase1Transition(
      next,
      "Golden Bough claimed. The stone gate is unlocked.",
      newlyClaimed ? 50 : 0,
      newlyClaimed,
      newlyClaimed ? "golden-bough-claimed" : undefined
    );
  }

  function handleEnterCave() {
    const result = enterPhase1Cave(phase1State);
    applyPhase1Transition(result.state, result.message, result.entered ? 50 : 0, result.entered);
  }

  function handleObserveShadowWall() {
    const result = observeShadowWall(phase1State);
    const newlyObserved = result.observed && !phase1State.shadowWallObserved;
    applyPhase1Transition(
      result.state,
      result.message,
      newlyObserved ? 50 : 0,
      newlyObserved
    );
  }

  const handleWorldInteract = useCallback(
    (target: WorldInteractTarget) => {
      if (target === "golden-bough") {
        if (phase1State.hasGoldenBough) return;
        const next = claimPhase1GoldenBough(phase1State);
        applyPhase1Transition(
          next,
          "Golden Bough claimed. The stone gate is unlocked.",
          50,
          true,
          "golden-bough-claimed"
        );
        return;
      }

      if (target === "cave-entrance") {
        const result = enterPhase1Cave(phase1State);
        applyPhase1Transition(
          result.state,
          result.message,
          result.entered ? 50 : 0,
          result.entered
        );
        return;
      }

      if (target === "shadow-wall") {
        const result = observeShadowWall(phase1State);
        const newlyObserved = result.observed && !phase1State.shadowWallObserved;
        applyPhase1Transition(
          result.state,
          result.message,
          newlyObserved ? 50 : 0,
          newlyObserved
        );
        return;
      }

      if (target === "tele-tree") {
        const result = growFirstTeleTree(phase1State);
        const newlyGrown =
          result.unlocked && phase1State.teleTreeBranches.length === 0;
        applyPhase1Transition(
          result.state,
          result.message,
          newlyGrown ? 100 : 0,
          newlyGrown,
          newlyGrown ? "first-tele-tree-grown" : undefined
        );
        return;
      }

      if (target === "level-one-entrance") {
        const result = enterLevelOneEntrance(phase1State);
        applyPhase1Transition(
          result.state,
          result.message,
          0,
          result.entered
        );
        return;
      }

      if (target === "first-chamber-relic") {
        const result = recoverFirstChamberRelic(phase1State);
        applyPhase1Transition(
          result.state,
          result.message,
          result.recovered ? 100 : 0,
          result.recovered,
          result.recovered ? "first-chamber-relic-recovered" : undefined
        );
        return;
      }

      const result = readAncientTablet(phase1State);
      if (!result.read) {
        setPhase1Message(result.message);
        return;
      }

      setShowAncientTablet(true);
      applyPhase1Transition(
        result.state,
        result.message,
        0,
        result.newlyRead,
        result.newlyRead ? "ancient-tablet-read" : undefined
      );
    },
    [applyPhase1Transition, phase1State]
  );

  const handleShadowWallComplete = useCallback(
    (summary: { knowledge: number; insight: number; entropy: number }) => {
      const result = completeShadowWallChallenge(phase1State);
      if (!result.completed) {
        setPhase1Message(result.message);
        return;
      }

      setPhase1State(result.state);
      setCaveState((previous) =>
        syncPhase1ToChamberState(previous, result.state)
      );
      setPhase1Message(
        `Shadow Wall solved (Knowledge +${summary.knowledge}, Entropy ${summary.entropy}). ${result.message}`
      );
      if (result.newlyCompleted) setXp((prev) => prev + 100);
    },
    [phase1State]
  );

  function handleSelectChamber(chamber: CaveChamberMeta) {
    setCaveState((prev) => selectChamberState(prev, chamber));
  }

  function handleSelectWarmWatersChamber(chamberId: string) {
    const chamber = CAVE_CHAMBERS.find((candidate) => candidate.id === chamberId);
    if (!chamber) return;
    setCaveState((prev) => selectChamberState(prev, chamber));
  }

  function handleProbeChamber() {
    setCaveState((prev) => stepChamberMetrics(prev, 10, 5));
    setXp((prev) => prev + 25);
  }

  function handleSimulateSnapshot() {
    if (!activeChamber) return;
    setCaveState((prev) =>
      applyEngineSnapshot(prev, {
        source: "cavesharp-telemetry",
        character: activeChamber.character,
        chamberId: activeChamber.id,
        fractalDepth: prev.fractalDepth + 1,
        threat: 0.45,
        corruption: 0.2,
      })
    );
  }

  function toggleLesson(lessonKey: string) {
    if (completed.includes(lessonKey)) return;
    setCompleted((prev) => [...prev, lessonKey]);
    setXp((prev) => prev + 50);
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 24, maxWidth: 940 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>Cave Cockpit</h1>
        <div>
          <strong>XP: {xp}</strong> | <strong>Level: {level}</strong>
        </div>
      </header>

      <section
        aria-label="Phase 1 Progression"
        style={{
          marginTop: 16,
          padding: 14,
          border: "1px solid #9ca3af",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            fontSize: 13,
            marginBottom: 10,
          }}
        >
          <span>
            Act: <strong>Phase 1 — Threshold &amp; Shadow</strong>
          </span>
          <span>
            Stage: <code>{phase1State.step}</code>
          </span>
          <span>
            Character: <code>{caveState.activeCharacter}</code>
          </span>
          <span>
            Wave: <code>{caveState.waveBand}</code>
          </span>
          <span>
            Golden Bough:{" "}
            <strong>{phase1State.hasGoldenBough ? "Claimed" : "Unclaimed"}</strong>
          </span>
          <span>
            TELE-TREE Level: <strong>{teleTreeLevel}</strong>
            {phase2Ready ? " (Phase 2 Ready)" : ""}
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <button type="button" onClick={handleClaimGoldenBough}>
            Claim Golden Bough
          </button>
          <button type="button" onClick={handleEnterCave}>
            Enter Cave
          </button>
          <button type="button" onClick={handleObserveShadowWall}>
            Observe Shadow Wall
          </button>
        </div>

        <pre
          style={{
            margin: 0,
            padding: 10,
            borderRadius: 6,
            background: "#f3f4f6",
            color: "#111827",
            fontFamily: "inherit",
            whiteSpace: "pre-wrap",
            fontSize: 13,
          }}
        >
          {phase1Message}
        </pre>
      </section>

      <QuestJournal
        quests={quests}
        completedQuestIds={questProgress.completedQuestIds}
        notice={questProgress.notice}
        hallOfEchoes={hallOfEchoes}
        hallUnlocked={phase1State.firstChamberRelicRecovered}
        scenarioUnlocked={teleTreeRootExists}
        hallPatternRecorded={hallPatternRecorded}
      />

      <section
        aria-label="Shadow Wall Vertical Slice"
        style={{
          marginTop: 16,
          padding: 14,
          border: "1px solid #9ca3af",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: showShadowWallSlice ? 12 : 0,
          }}
        >
          <div>
            <strong>Chamber 001 Vertical Slice — Shadow Wall</strong>
            <div style={{ fontSize: 12, color: "#4b5563" }}>
              WASD to move, E to observe, Q for PRE-WAVES, F to follow shadow source
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowShadowWallSlice((prev) => !prev)}
          >
            {showShadowWallSlice ? "Hide Chamber" : "Show Chamber"}
          </button>
        </div>

        {showShadowWallSlice &&
          (phase1State.enteredCave ? (
            <ShadowWallChamber onComplete={handleShadowWallComplete} />
          ) : (
            <p>Enter the Cave to access Chamber 001.</p>
          ))}
      </section>

      <ScenarioRoom
        unlocked={teleTreeRootExists}
        savedRecord={
          isRecordForScenarioFixture(scenarioLearningRecord)
            ? scenarioLearningRecord
            : null
        }
        questCompleted={scenarioReviewCompleted}
        branchGrown={reflectionBranchGrown}
        canGrowBranch={canGrowReflectionBranch}
        branchBlockReason={reflectionBranchBlockReason}
        onSaveReflection={handleSaveScenarioReflection}
        onGrowBranch={handleGrowReflectionBranch}
      />

      <HallOfEchoes
        state={hallOfEchoes}
        unlocked={phase1State.firstChamberRelicRecovered}
        onRecordObservation={handleRecordObservation}
        onRecordMemory={handleRecordMemory}
        onRecordPattern={handleRecordPattern}
      />

      <section
        aria-label="Chamber and Character Bar"
        style={{
          marginTop: 16,
          padding: 14,
          border: "1px solid #d1d5db",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 10,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {visibleChambers.map((chamber) => {
              const isSelected = chamber.id === activeChamber?.id;
              return (
                <button
                  key={chamber.id}
                  type="button"
                  onClick={() => handleSelectChamber(chamber)}
                  style={{ fontWeight: isSelected ? 700 : 400 }}
                >
                  {chamber.title} ({chamber.character})
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              onClick={() => setCaveState((prev) => setChamberModeState(prev, "three"))}
              style={{ fontWeight: caveState.chamberMode === "three" ? 700 : 400 }}
            >
              3 Chambers
            </button>
            <button
              type="button"
              onClick={() => setCaveState((prev) => setChamberModeState(prev, "all"))}
              style={{ fontWeight: caveState.chamberMode === "all" ? 700 : 400 }}
            >
              All 5
            </button>
            <button
              type="button"
              onClick={() => setShowWarmWaters((prev) => !prev)}
              style={{ fontWeight: showWarmWaters ? 700 : 400 }}
            >
              {showWarmWaters ? "Hide Warm Waters" : "Warm Waters Hub"}
            </button>
            <button
              type="button"
              onClick={() => setShowCaveScene((prev) => !prev)}
              style={{ fontWeight: showCaveScene ? 700 : 400 }}
            >
              {showCaveScene ? "Hide 3D World" : "Show 3D World"}
            </button>
          </div>
        </div>

        {showWarmWaters && activeChamber && (
          <WarmWatersHub
            activeChamberId={activeChamber.id}
            activeCharacter={activeChamber.character}
            fractalDepth={caveState.fractalDepth}
            tension={caveState.tension}
            ecology={caveState.ecology}
            chamberOptions={CAVE_CHAMBERS.map((c) => ({
              id: c.id,
              title: c.title,
              character: c.character,
            }))}
            onSelectChamberId={handleSelectWarmWatersChamber}
          />
        )}

        {activeChamber && (
          <div style={{ marginTop: 12, display: "flex", gap: 14, alignItems: "flex-start" }}>
            <img
              src={activeChamber.spriteUrl}
              alt={activeChamber.character}
              width={64}
              height={64}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
              style={{ borderRadius: 6, objectFit: "cover" }}
            />
            <div>
              <div>
                <strong>{activeChamber.roleLabel}</strong> — Chamber: <code>{activeChamber.id}</code>
              </div>
              <p style={{ margin: "6px 0" }}>{activeChamber.prompt}</p>
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                Sprite: <code>{activeChamber.spriteUrl}</code> | GLB:{" "}
                <code>{activeChamber.glbUrl}</code>
                {caveState.lastSource ? (
                  <>
                    {" "}
                    | Source: <code>{caveState.lastSource}</code>
                  </>
                ) : null}
              </div>
              <div
                style={{
                  marginTop: 8,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <span>
                  Depth: <strong>{caveState.fractalDepth}</strong> | Tension:{" "}
                  <strong>{caveState.tension}</strong> | Ecology:{" "}
                  <strong>{caveState.ecology}</strong>
                </span>
                <button type="button" onClick={handleProbeChamber}>
                  Probe Chamber (+10 Tension, +5 Ecology, +25 XP)
                </button>
                <button type="button" onClick={handleSimulateSnapshot}>
                  Apply Test Snapshot
                </button>
              </div>
            </div>
          </div>
        )}

        {showCaveScene && (
          <section aria-label="3D Cave World" style={{ marginTop: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 8,
                fontSize: 12,
                color: "#6b7280",
              }}
            >
              <span>
                Click the world, then use WASD/arrows to move the explorer · drag to orbit · scroll to zoom
              </span>
              <button type="button" onClick={() => setShowAvatarComparison(true)}>
                Compare Trog avatars
              </button>
              {phase1State.teleTreeBranches.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleWorldInteract("ancient-tablet")}
                >
                  Read Ancient Tablet
                </button>
              )}
              {phase1State.shadowWallChallengeCompleted &&
                phase1State.teleTreeBranches.length === 0 && (
                  <button
                    type="button"
                    onClick={() => handleWorldInteract("tele-tree")}
                  >
                    Awaken TELE-TREE
                  </button>
                )}
              {phase1State.ancientTabletRead &&
                !phase1State.enteredLevelOne && (
                  <button
                    type="button"
                    onClick={() => handleWorldInteract("level-one-entrance")}
                  >
                    Enter Level 1 Entrance
                  </button>
                )}
              {phase1State.enteredLevelOne &&
                !phase1State.firstChamberRelicRecovered && (
                  <button
                    type="button"
                    onClick={() => handleWorldInteract("first-chamber-relic")}
                  >
                    Recover Resonance Shard
                  </button>
                )}
            </div>
            <RenzoverseTelemetryPanel />
            <CaveSceneViewport
              worldState={caveState}
              phase1State={phase1State}
              initialPlayerPosition={playerPosition}
              onInteract={handleWorldInteract}
              onPlayerPositionChange={handlePlayerPositionChange}
              style={{ height: 420, borderRadius: 8 }}
            />
          </section>
        )}
      </section>

      <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
        {tracks.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveTrackId(t.id);
              setActiveModuleIndex(0);
            }}
            style={{ fontWeight: t.id === track?.id ? 700 : 400 }}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <h2>{currentModule?.title ?? "No Module"}</h2>
        {(currentModule?.lessons ?? []).map((lesson, idx) => {
          const key = `${track?.id ?? "track"}:${modIndex}:${idx}`;
          const isDone = completed.includes(key);
          return (
            <div key={key} style={{ marginBottom: 10 }}>
              <span>{lesson} </span>
              <button type="button" disabled={isDone} onClick={() => toggleLesson(key)}>
                {isDone ? "Completed" : "Complete (+50 XP)"}
              </button>
            </div>
          );
        })}
      </div>

      {showAvatarComparison && (
        <AvatarComparison onClose={() => setShowAvatarComparison(false)} />
      )}

      {showAncientTablet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ancient Tablet"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10,
            display: "grid",
            placeItems: "center",
            padding: 20,
            background: "rgba(9, 11, 18, 0.78)",
          }}
        >
          <section
            style={{
              width: "min(560px, 100%)",
              padding: 24,
              border: "1px solid #67e8d0",
              borderRadius: 12,
              background: "#14201f",
              color: "#f8fafc",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Ancient Tablet</h2>
            <blockquote style={{ margin: "16px 0", lineHeight: 1.7 }}>
              {ANCIENT_TABLET_INSCRIPTION}
            </blockquote>
            <p>
              The First Civilization Fragment is recorded in your Quest Journal.
            </p>
            <button
              type="button"
              onClick={() => setShowAncientTablet(false)}
              autoFocus
            >
              Close Ancient Tablet
            </button>
          </section>
        </div>
      )}

      <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
        <button type="button" onClick={() => setXp((prev) => prev + 75)}>
          +75 XP
        </button>
        <button type="button" onClick={() => setXp((prev) => prev + 100)}>
          +100 XP
        </button>
      </div>
    </div>
  );
}