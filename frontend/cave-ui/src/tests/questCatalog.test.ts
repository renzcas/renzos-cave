import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  completeQuestForEvent,
  getQuestStatus,
  parseQuestCatalog,
} from "../quests/questCatalog.ts";
import {
  loadQuestProgress,
  saveQuestProgress,
  type QuestProgressStorage,
} from "../quests/questProgress.ts";

const catalogSource = readFileSync(
  new URL("../quests/quests.yaml", import.meta.url),
  "utf8"
);
const quests = parseQuestCatalog(catalogSource);

test("loads all fifteen quests and keeps unavailable regions planned", () => {
  assert.equal(quests.length, 15);
  assert.equal(getQuestStatus(quests[0], []), "available");
  assert.equal(getQuestStatus(quests[1], []), "locked");
  const forgottenForest = quests.find(
    (quest) => quest.id === "forgotten-forest"
  );
  assert.ok(forgottenForest);
  assert.equal(
    getQuestStatus(forgottenForest, ["warm-waters"]),
    "planned"
  );
  assert.equal(getQuestStatus(quests[3], ["warm-waters"]), "available");
  assert.match(quests[2].lore ?? "", /The Cave remembers what the world forgets/);
});

test("keeps Reflection Branch progression behind the scenario review", () => {
  const beforeReview = completeQuestForEvent(
    quests,
    ["golden-bough", "shadow-wall"],
    "reflection-branch-grown"
  );
  assert.equal(beforeReview.newlyCompleted, null);

  const review = completeQuestForEvent(
    quests,
    ["golden-bough", "shadow-wall"],
    "scenario-reflection-saved"
  );
  assert.equal(review.newlyCompleted?.id, "scenario-evidence-review");

  const branch = completeQuestForEvent(
    quests,
    review.completedIds,
    "reflection-branch-grown"
  );
  assert.equal(branch.newlyCompleted?.id, "reflection-branch");
});

test("blocks out-of-order events and completes each quest only once", () => {
  const premature = completeQuestForEvent(quests, [], "first-tele-tree-grown");
  assert.equal(premature.newlyCompleted, null);
  assert.deepEqual(premature.completedIds, []);

  const first = completeQuestForEvent(
    quests,
    premature.completedIds,
    "golden-bough-claimed"
  );
  assert.equal(first.newlyCompleted?.id, "golden-bough");

  const duplicate = completeQuestForEvent(
    quests,
    first.completedIds,
    "golden-bough-claimed"
  );
  assert.equal(duplicate.newlyCompleted, null);
  assert.deepEqual(duplicate.completedIds, ["golden-bough"]);

  const second = completeQuestForEvent(
    quests,
    duplicate.completedIds,
    "first-tele-tree-grown"
  );
  assert.equal(second.newlyCompleted?.id, "shadow-wall");

  const warmWatersBeforeTablet = completeQuestForEvent(
    quests,
    [...second.completedIds, "shadow-wall"],
    "warm-waters-chamber-selected"
  );
  assert.equal(warmWatersBeforeTablet.newlyCompleted, null);
  const warmWaters = completeQuestForEvent(
    quests,
    [...second.completedIds, "shadow-wall"],
    "ancient-tablet-read"
  );
  assert.equal(warmWaters.newlyCompleted?.id, "warm-waters");
  const firstEcho = completeQuestForEvent(
    quests,
    warmWaters.completedIds,
    "first-chamber-relic-recovered"
  );
  assert.equal(firstEcho.newlyCompleted?.id, "first-chamber-relic");
});

test("rejects unknown prerequisites and cyclic quest chains", () => {
  const baseQuest = `- id: one
  title: One
  region: Test
  implementation: playable
  objective: Complete the test.
  learning: Learn the test.
  reward: Test token
  prerequisites: []
  completionEvent: one-done
`;
  assert.throws(
    () =>
      parseQuestCatalog(
        baseQuest.replace("prerequisites: []", "prerequisites: [missing]")
      ),
    /unknown prerequisite/
  );

  const cyclicQuests = `${baseQuest.replace(
    "prerequisites: []",
    "prerequisites: [two]"
  )}- id: two
  title: Two
  region: Test
  implementation: playable
  objective: Complete the test.
  learning: Learn the test.
  reward: Test token
  prerequisites: [one]
  completionEvent: two-done
`;
  assert.throws(() => parseQuestCatalog(cyclicQuests), /cycle/);
});

test("persists valid progress and rejects out-of-order saved completions", () => {
  let serialized: string | null = null;
  const storage: QuestProgressStorage = {
    getItem: () => serialized,
    setItem: (_key, value) => {
      serialized = value;
    },
  };

  assert.equal(saveQuestProgress(storage, ["golden-bough"]), null);
  assert.deepEqual(loadQuestProgress(storage, quests), {
    completedQuestIds: ["golden-bough"],
    notice: null,
  });

  serialized = JSON.stringify(["shadow-wall", "unknown-quest"]);
  const invalidProgress = loadQuestProgress(storage, quests);
  assert.deepEqual(invalidProgress.completedQuestIds, []);
  assert.match(invalidProgress.notice ?? "", /out-of-order/);
});
