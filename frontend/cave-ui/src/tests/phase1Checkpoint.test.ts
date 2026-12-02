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
  createPhase1State,
  enterLevelOneEntrance,
  enterPhase1Cave,
  growFirstTeleTree,
  observeShadowWall,
  recoverFirstChamberRelic,
  readAncientTablet,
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
const checkpointKey = "renzos-cave.phase1-checkpoint.v2";
const previousCheckpointKey = "renzos-cave.phase1-checkpoint.v1";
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
    xp: 450,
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
  assert.equal(restored.notice, null);
});

test("migrates a version 1 checkpoint to the version 2 state shape", () => {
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
  values.set(previousCheckpointKey, JSON.stringify(versionOneCheckpoint));

  const restored = loadPhase1Checkpoint(storage, quests);

  assert.equal(restored.phase1State.enteredLevelOne, true);
  assert.equal(restored.phase1State.firstChamberRelicRecovered, false);
  assert.deepEqual(restored.playerPosition, versionOneCheckpoint.playerPosition);
  assert.equal(restored.xp, 350);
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
