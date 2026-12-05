import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CAVE_CHAMBERS,
  initialCaveState,
  selectChamberState,
} from "../cave/chamberState.ts";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createHallOfEchoesState,
  createPhase1State,
  enterLevelOneEntrance,
  enterPhase1Cave,
  HALL_OF_ECHOES_FRAGMENT_IDS,
  growFirstTeleTree,
  growTeleTreeBranch,
  observeShadowWall,
  recordHallOfEchoFragment,
  recoverFirstChamberRelic,
  readAncientTablet,
  type HallOfEchoesState,
} from "../cave/phase1Cave.ts";
import {
  loadPhase1Checkpoint,
  savePhase1Checkpoint,
} from "../cave/phase1Checkpoint.ts";
import { syncPhase1ToChamberState } from "../cave/phase1Sync.ts";
import { parseQuestCatalog } from "../quests/questCatalog.ts";
import type { QuestProgressStorage } from "../quests/questProgress.ts";

const quests = parseQuestCatalog(
  readFileSync(new URL("../quests/quests.yaml", import.meta.url), "utf8")
);
const checkpointKey = "renzos-cave.phase1-checkpoint.v4";
const versionThreeCheckpointKey = "renzos-cave.phase1-checkpoint.v3";
const versionTwoCheckpointKey = "renzos-cave.phase1-checkpoint.v2";
const versionOneCheckpointKey = "renzos-cave.phase1-checkpoint.v1";
const legacyQuestKey = "renzos-cave.quest-progress.v1";

function createStorage(): {
  storage: QuestProgressStorage;
  values: Map<string, string>;
} {
  const values = new Map<string, string>();
  return {
    values,
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  };
}

function createLevelOneState() {
  let state = claimPhase1GoldenBough(createPhase1State());
  state = enterPhase1Cave(state).state;
  state = observeShadowWall(state).state;
  state = completeShadowWallChallenge(state).state;
  state = growFirstTeleTree(state).state;
  state = readAncientTablet(state).state;
  return enterLevelOneEntrance(state).state;
}

test("saves and restores world, quest, relic, XP, and player state", () => {
  const { storage } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const hallOfEchoes = HALL_OF_ECHOES_FRAGMENT_IDS.reduce(
    (state, fragment) => recordHallOfEchoFragment(state, fragment).state,
    createHallOfEchoesState()
  );
  const caveState = syncPhase1ToChamberState(
    selectChamberState(initialCaveState, CAVE_CHAMBERS[1]),
    phase1State
  );
  const snapshot = {
    phase1State,
    caveState,
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 9.2, z: -4.7 },
    xp: 550,
    hallOfEchoes,
  };

  assert.equal(savePhase1Checkpoint(storage, snapshot, quests), null);
  const restored = loadPhase1Checkpoint(storage, quests);

  assert.deepEqual(restored.phase1State, phase1State);
  assert.deepEqual(restored.playerPosition, snapshot.playerPosition);
  assert.equal(restored.xp, snapshot.xp);
  assert.equal(restored.phase1State.firstChamberRelicRecovered, true);
  assert.equal(restored.caveState.activeChamberId, "twin-hearth");
  assert.equal(restored.caveState.goldenBoughClaimed, true);
  assert.deepEqual(restored.completedQuestIds, snapshot.completedQuestIds);
  assert.deepEqual(restored.hallOfEchoes, hallOfEchoes);
  assert.equal(restored.hallOfEchoes.civilizationFragmentII, true);
  assert.equal(restored.hallOfEchoes.xpAwarded, true);
  assert.equal(restored.notice, null);
});

test("saves and restores the scenario reflection and its TELE-TREE branch", () => {
  const { storage } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const hallOfEchoes = HALL_OF_ECHOES_FRAGMENT_IDS.reduce(
    (state, fragment) => recordHallOfEchoFragment(state, fragment).state,
    createHallOfEchoesState()
  );
  const scenarioLearningRecord = {
    schemaVersion: "1.0.0" as const,
    eventId: "evt-basin-resilience-01",
    questId: "scenario-evidence-review",
    selectedClaimId: "diversion-rumor",
    promptId: "separate-evidence-from-inference",
    savedAt: "2026-12-03T00:30:00Z",
    reflection:
      "The reports support missed telemetry and scheduled maintenance; the diversion remains unverified.",
  };
  const growth = growTeleTreeBranch(
    phase1State,
    {
      branchId: "reflection",
      source: "scenario-event",
      scenarioId: scenarioLearningRecord.eventId,
      reflectionId: scenarioLearningRecord.promptId,
      patternRef: "hall-of-echoes.pattern",
      createdAt: scenarioLearningRecord.savedAt,
    },
    { reflectionCompleted: true, hallPatternRecorded: true }
  );
  assert.equal(growth.success, true);

  const checkpoint = {
    phase1State: growth.state,
    caveState: syncPhase1ToChamberState(initialCaveState, growth.state),
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 4.5, z: -2.25 },
    xp: 500,
    hallOfEchoes,
    scenarioLearningRecord,
  };

  assert.equal(savePhase1Checkpoint(storage, checkpoint, quests), null);
  const reflectionWithoutRoot = {
    ...checkpoint,
    phase1State: {
      ...growth.state,
      teleTreeBranches: growth.state.teleTreeBranches.filter(
        (branch) => branch.id !== "root-belief-branch"
      ),
    },
  };
  assert.match(
    savePhase1Checkpoint(storage, reflectionWithoutRoot, quests) ?? "",
    /Reflection Branch prerequisites are missing/
  );
  const restored = loadPhase1Checkpoint(storage, quests);
  const replay = growTeleTreeBranch(
    restored.phase1State,
    {
      branchId: "reflection",
      source: "scenario-event",
      scenarioId: scenarioLearningRecord.eventId,
      reflectionId: scenarioLearningRecord.promptId,
      patternRef: "hall-of-echoes.pattern",
      createdAt: scenarioLearningRecord.savedAt,
    },
    { reflectionCompleted: true, hallPatternRecorded: true }
  );

  assert.deepEqual(restored.scenarioLearningRecord, scenarioLearningRecord);
  assert.deepEqual(restored.phase1State.teleTreeBranches, growth.state.teleTreeBranches);
  assert.equal(replay.success, true);
  assert.equal(replay.newlyCreated, false);
  assert.equal(replay.state.teleTreeBranches.length, 2);
  assert.deepEqual(restored.completedQuestIds, [
    "golden-bough",
    "shadow-wall",
    "warm-waters",
    "first-chamber-relic",
    "scenario-evidence-review",
    "reflection-branch",
  ]);
  assert.equal(restored.xp, checkpoint.xp);
  assert.equal(restored.notice, null);
});

test("persists a record-only reflection without completing its quest", () => {
  const { storage } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const hallOfEchoes = HALL_OF_ECHOES_FRAGMENT_IDS.reduce(
    (state, fragment) => recordHallOfEchoFragment(state, fragment).state,
    createHallOfEchoesState()
  );
  const scenarioLearningRecord = {
    schemaVersion: "1.0.0" as const,
    eventId: "evt-basin-resilience-01",
    questId: "scenario-evidence-review",
    selectedClaimId: "diversion-rumor",
    promptId: "separate-evidence-from-inference",
    savedAt: "2026-12-03T00:30:00Z",
    reflection: "The cause remains uncertain.",
  };
  const completedQuestIds = [
    "golden-bough",
    "shadow-wall",
    "warm-waters",
    "first-chamber-relic",
  ];
  const checkpoint = {
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds,
    playerPosition: { x: 4.5, z: -2.25 },
    xp: 500,
    hallOfEchoes,
    scenarioLearningRecord,
  };

  assert.equal(
    savePhase1Checkpoint(storage, checkpoint, quests, {
      completeScenarioQuestFromRecord: false,
    }),
    null
  );
  const restored = loadPhase1Checkpoint(storage, quests);

  assert.deepEqual(restored.scenarioLearningRecord, scenarioLearningRecord);
  assert.deepEqual(restored.completedQuestIds, completedQuestIds);
  assert.equal(restored.phase1State.teleTreeBranches.length, 1);
  assert.equal(restored.xp, checkpoint.xp);
});

test("orphaned_branch_is_rejected_without_discarding_valid_progress", () => {
  const { storage, values } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const hallOfEchoes = HALL_OF_ECHOES_FRAGMENT_IDS.reduce(
    (state, fragment) => recordHallOfEchoFragment(state, fragment).state,
    createHallOfEchoesState()
  );
  const scenarioLearningRecord = {
    schemaVersion: "1.0.0" as const,
    eventId: "evt-basin-resilience-01",
    questId: "scenario-evidence-review",
    selectedClaimId: "diversion-rumor",
    promptId: "separate-evidence-from-inference",
    savedAt: "2026-12-03T00:30:00Z",
    reflection: "The cause remains uncertain.",
  };
  const growth = growTeleTreeBranch(
    phase1State,
    {
      branchId: "reflection",
      source: "scenario-event",
      scenarioId: scenarioLearningRecord.eventId,
      reflectionId: scenarioLearningRecord.promptId,
      patternRef: "hall-of-echoes.pattern",
      createdAt: scenarioLearningRecord.savedAt,
    },
    { reflectionCompleted: true, hallPatternRecorded: true }
  );
  assert.equal(growth.success, true);

  const checkpoint = {
    phase1State: growth.state,
    caveState: syncPhase1ToChamberState(initialCaveState, growth.state),
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 4.5, z: -2.25 },
    xp: 500,
    hallOfEchoes,
    scenarioLearningRecord,
  };
  assert.equal(savePhase1Checkpoint(storage, checkpoint, quests), null);

  const serialized = values.get(checkpointKey);
  assert.ok(serialized);
  const malformed = JSON.parse(serialized) as {
    phase1State: { teleTreeBranches: Array<{ id: string }> };
  };
  malformed.phase1State.teleTreeBranches =
    malformed.phase1State.teleTreeBranches.filter(
      (branch) => branch.id !== "root-belief-branch"
    );
  storage.setItem(checkpointKey, JSON.stringify(malformed));

  const restored = loadPhase1Checkpoint(storage, quests);
  const branchIds = restored.phase1State.teleTreeBranches.map(
    (branch) => branch.id
  );
  assert.ok(branchIds.includes("root-belief-branch"));
  assert.equal(branchIds.includes("reflection"), false);
  assert.equal(restored.phase1State.firstChamberRelicRecovered, true);
  assert.ok(restored.completedQuestIds.includes("first-chamber-relic"));
  assert.equal(
    restored.completedQuestIds.includes("scenario-evidence-review"),
    false
  );
  assert.equal(restored.completedQuestIds.includes("reflection-branch"), false);
  assert.equal(restored.xp, 450);
  assert.deepEqual(restored.scenarioLearningRecord, scenarioLearningRecord);
});

test("records Hall fragments and grants the Civilization Fragment II XP once", () => {
  let state = createHallOfEchoesState();
  for (const fragment of HALL_OF_ECHOES_FRAGMENT_IDS.slice(0, 2)) {
    const result = recordHallOfEchoFragment(state, fragment);
    assert.equal(result.xpReward, 0);
    state = result.state;
  }

  const completion = recordHallOfEchoFragment(
    state,
    HALL_OF_ECHOES_FRAGMENT_IDS[2]
  );
  assert.equal(completion.newlyCompleted, true);
  assert.equal(completion.xpReward, 100);
  assert.equal(completion.state.civilizationFragmentII, true);
  assert.equal(completion.state.xpAwarded, true);

  const duplicate = recordHallOfEchoFragment(
    completion.state,
    HALL_OF_ECHOES_FRAGMENT_IDS[2]
  );
  assert.equal(duplicate.newlyRecorded, false);
  assert.equal(duplicate.xpReward, 0);
  assert.deepEqual(duplicate.state, completion.state);

  const previouslyAwarded = recordHallOfEchoFragment(
    { ...state, xpAwarded: true },
    HALL_OF_ECHOES_FRAGMENT_IDS[2]
  );
  assert.equal(previouslyAwarded.newlyCompleted, true);
  assert.equal(previouslyAwarded.xpReward, 0);
  assert.equal(previouslyAwarded.state.xpAwarded, true);
});

test("rejects Hall fragments recorded out of order", () => {
  const initialState = createHallOfEchoesState();
  const earlyMemory = recordHallOfEchoFragment(initialState, "memory");

  assert.deepEqual(earlyMemory.state, initialState);
  assert.equal(earlyMemory.newlyRecorded, false);
  assert.equal(earlyMemory.newlyCompleted, false);
  assert.equal(earlyMemory.xpReward, 0);

  const observation = recordHallOfEchoFragment(
    initialState,
    "observation"
  ).state;
  const earlyPattern = recordHallOfEchoFragment(observation, "pattern");

  assert.deepEqual(earlyPattern.state, observation);
  assert.equal(earlyPattern.newlyRecorded, false);
  assert.equal(earlyPattern.newlyCompleted, false);
  assert.equal(earlyPattern.xpReward, 0);
});

test("persists Fragment I across reload without awarding XP", () => {
  const { storage } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const hallOfEchoes = recordHallOfEchoFragment(
    createHallOfEchoesState(),
    "observation"
  ).state;
  const checkpoint = {
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 7.6, z: -8.7 },
    xp: 450,
    hallOfEchoes,
  };

  assert.equal(savePhase1Checkpoint(storage, checkpoint, quests), null);
  const restored = loadPhase1Checkpoint(storage, quests);
  const repeated = recordHallOfEchoFragment(
    restored.hallOfEchoes,
    "observation"
  );

  assert.deepEqual(restored.hallOfEchoes.recordedFragments, ["observation"]);
  assert.equal(restored.hallOfEchoes.civilizationFragmentII, false);
  assert.equal(restored.hallOfEchoes.xpAwarded, false);
  assert.equal(restored.xp, checkpoint.xp);
  assert.equal(repeated.newlyRecorded, false);
  assert.equal(repeated.xpReward, 0);
});

test("persists Fragment II progress and its lore without awarding XP", () => {
  const { storage } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const hallAfterObservation = recordHallOfEchoFragment(
    createHallOfEchoesState(),
    "observation"
  ).state;
  const hallOfEchoes = recordHallOfEchoFragment(
    hallAfterObservation,
    "memory"
  ).state;
  const checkpoint = {
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 7.6, z: -8.7 },
    xp: 450,
    hallOfEchoes,
  };

  assert.equal(savePhase1Checkpoint(storage, checkpoint, quests), null);
  const restored = loadPhase1Checkpoint(storage, quests);
  const repeated = recordHallOfEchoFragment(restored.hallOfEchoes, "memory");

  assert.deepEqual(restored.hallOfEchoes.recordedFragments, [
    "observation",
    "memory",
  ]);
  assert.equal(restored.hallOfEchoes.civilizationFragmentII, false);
  assert.equal(restored.hallOfEchoes.xpAwarded, false);
  assert.equal(restored.xp, checkpoint.xp);
  assert.equal(restored.playerPosition.x, checkpoint.playerPosition.x);
  assert.equal(restored.playerPosition.z, checkpoint.playerPosition.z);
  assert.equal(repeated.newlyRecorded, false);
  assert.equal(repeated.xpReward, 0);
});

test("migrates a version 1 checkpoint to the version 4 state shape", () => {
  const { storage, values } = createStorage();
  const phase1State = createLevelOneState();
  const { firstChamberRelicRecovered: _unused, ...versionOnePhase } =
    phase1State;
  const versionOneCheckpoint = {
    version: 1,
    phase1State: versionOnePhase,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: ["golden-bough", "shadow-wall", "warm-waters"],
    playerPosition: { x: 4, z: -7 },
  };
  values.set(versionOneCheckpointKey, JSON.stringify(versionOneCheckpoint));

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.equal(restored.phase1State.enteredLevelOne, true);
  assert.equal(restored.phase1State.firstChamberRelicRecovered, false);
  assert.deepEqual(restored.playerPosition, versionOneCheckpoint.playerPosition);
  assert.equal(restored.xp, 350);
  assert.deepEqual(restored.hallOfEchoes, createHallOfEchoesState());
  assert.equal(restored.notice, null);
});

test("migrates a version 2 checkpoint while preserving progress and initializing Hall state", () => {
  const { storage, values } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const versionTwoCheckpoint = {
    version: 2,
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 6, z: -8 },
    xp: 450,
  };
  values.set(versionTwoCheckpointKey, JSON.stringify(versionTwoCheckpoint));

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.equal(restored.phase1State.firstChamberRelicRecovered, true);
  assert.deepEqual(restored.playerPosition, versionTwoCheckpoint.playerPosition);
  assert.equal(restored.xp, versionTwoCheckpoint.xp);
  assert.deepEqual(restored.completedQuestIds, versionTwoCheckpoint.completedQuestIds);
  assert.deepEqual(restored.hallOfEchoes, createHallOfEchoesState());
  assert.equal(restored.notice, null);
});

test("migrates a version 3 checkpoint with its Hall progress intact", () => {
  const { storage, values } = createStorage();
  const phase1State = recoverFirstChamberRelic(createLevelOneState()).state;
  const versionThreeCheckpoint = {
    version: 3,
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: [
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ],
    playerPosition: { x: 6, z: -8 },
    xp: 450,
    hallOfEchoes: createHallOfEchoesState(),
  };
  values.set(
    versionThreeCheckpointKey,
    JSON.stringify(versionThreeCheckpoint)
  );

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.deepEqual(restored.phase1State, phase1State);
  assert.deepEqual(restored.playerPosition, versionThreeCheckpoint.playerPosition);
  assert.equal(restored.xp, versionThreeCheckpoint.xp);
  assert.deepEqual(restored.hallOfEchoes, createHallOfEchoesState());
  assert.equal(restored.scenarioLearningRecord, null);
  assert.equal(restored.notice, null);
});

test("migrates existing quest progress into a valid Phase 1 checkpoint", () => {
  const { storage, values } = createStorage();
  values.set(
    legacyQuestKey,
    JSON.stringify(["golden-bough", "shadow-wall", "warm-waters"])
  );

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.equal(restored.phase1State.hasGoldenBough, true);
  assert.equal(restored.phase1State.teleTreeBranches.length, 1);
  assert.equal(restored.phase1State.ancientTabletRead, true);
  assert.equal(restored.caveState.goldenBoughClaimed, true);
  assert.deepEqual(restored.hallOfEchoes, createHallOfEchoesState());
  assert.deepEqual(restored.completedQuestIds, [
    "golden-bough",
    "shadow-wall",
    "warm-waters",
  ]);
  assert.deepEqual(restored.playerPosition, { x: 0, z: 10.5 });
  assert.equal(restored.xp, 350);
});

test("rebuilds Level 1 relic state when legacy quest IDs are ahead of Phase 1", () => {
  const { storage, values } = createStorage();
  values.set(
    legacyQuestKey,
    JSON.stringify([
      "golden-bough",
      "shadow-wall",
      "warm-waters",
      "first-chamber-relic",
    ])
  );

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.equal(restored.phase1State.firstChamberRelicRecovered, true);
  assert.equal(restored.phase1State.step, "level-one-chamber");
  assert.equal(restored.xp, 450);
  assert.deepEqual(restored.completedQuestIds, [
    "golden-bough",
    "shadow-wall",
    "warm-waters",
    "first-chamber-relic",
  ]);
});

test("reports an unsupported checkpoint and falls back to validated legacy progress", () => {
  const { storage, values } = createStorage();
  values.set(checkpointKey, JSON.stringify({ version: 99 }));
  values.set(legacyQuestKey, JSON.stringify(["golden-bough"]));

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.equal(restored.phase1State.hasGoldenBough, true);
  assert.match(restored.notice ?? "", /version is unsupported/);
});

test("saves valid quest IDs while reporting rejected IDs", () => {
  const { storage } = createStorage();
  const phase1State = claimPhase1GoldenBough(createPhase1State());
  const checkpoint = {
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: ["golden-bough", "not-a-quest"],
    playerPosition: { x: 2, z: 3 },
    xp: 50,
  };

  assert.match(
    savePhase1Checkpoint(storage, checkpoint, quests) ?? "",
    /invalid or out-of-order saved quests/i
  );
  const restored = loadPhase1Checkpoint(storage, quests);
  assert.deepEqual(restored.completedQuestIds, ["golden-bough"]);
  assert.deepEqual(restored.playerPosition, checkpoint.playerPosition);
  assert.equal(restored.xp, checkpoint.xp);
});

test("rejects a Civilization Fragment II reward without all three Echo Fragments", () => {
  const { storage } = createStorage();
  const phase1State = claimPhase1GoldenBough(createPhase1State());
  const invalidHallOfEchoes: HallOfEchoesState = {
    recordedFragments: ["observation"],
    civilizationFragmentII: true,
    xpAwarded: false,
  };
  const checkpoint = {
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: ["golden-bough"],
    playerPosition: { x: 2, z: 3 },
    xp: 50,
    hallOfEchoes: invalidHallOfEchoes,
  };

  assert.match(
    savePhase1Checkpoint(storage, checkpoint, quests) ?? "",
    /state is invalid/i
  );
});

test("resets malformed Hall data without discarding a valid Cave checkpoint", () => {
  const { storage, values } = createStorage();
  const phase1State = claimPhase1GoldenBough(createPhase1State());
  const checkpoint = {
    version: 3,
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: ["golden-bough"],
    playerPosition: { x: 2, z: 3 },
    xp: 75,
    hallOfEchoes: {
      recordedFragments: ["unknown-fragment"],
      civilizationFragmentII: false,
      xpAwarded: false,
    },
  };
  values.set(checkpointKey, JSON.stringify(checkpoint));

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.deepEqual(restored.phase1State, phase1State);
  assert.deepEqual(restored.playerPosition, checkpoint.playerPosition);
  assert.equal(restored.xp, checkpoint.xp);
  assert.deepEqual(restored.hallOfEchoes, createHallOfEchoesState());
  assert.match(restored.notice ?? "", /Hall of Echoes state was invalid/);
});

test("rejects out-of-order Hall fragments when saving a checkpoint", () => {
  const { storage } = createStorage();
  const phase1State = claimPhase1GoldenBough(createPhase1State());
  const hallOfEchoes: HallOfEchoesState = {
    recordedFragments: ["memory", "observation"],
    civilizationFragmentII: false,
    xpAwarded: false,
  };
  const checkpoint = {
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: ["golden-bough"],
    playerPosition: { x: 2, z: 3 },
    xp: 75,
    hallOfEchoes,
  };

  assert.match(
    savePhase1Checkpoint(storage, checkpoint, quests) ?? "",
    /state is invalid/i
  );
});

test("resets persisted out-of-order Hall fragments without discarding Cave progress", () => {
  const { storage, values } = createStorage();
  const phase1State = claimPhase1GoldenBough(createPhase1State());
  const checkpoint = {
    version: 4,
    phase1State,
    caveState: syncPhase1ToChamberState(initialCaveState, phase1State),
    completedQuestIds: ["golden-bough"],
    playerPosition: { x: 2, z: 3 },
    xp: 75,
    hallOfEchoes: {
      recordedFragments: ["memory", "observation", "pattern"],
      civilizationFragmentII: true,
      xpAwarded: true,
    },
  };
  values.set(checkpointKey, JSON.stringify(checkpoint));

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.deepEqual(restored.phase1State, phase1State);
  assert.deepEqual(restored.playerPosition, checkpoint.playerPosition);
  assert.equal(restored.xp, checkpoint.xp);
  assert.deepEqual(restored.hallOfEchoes, createHallOfEchoesState());
  assert.match(restored.notice ?? "", /Hall of Echoes state was invalid/);
});
