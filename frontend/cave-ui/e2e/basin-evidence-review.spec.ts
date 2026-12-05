import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  CAVE_CHAMBERS,
  initialCaveState,
  selectChamberState,
} from "../src/cave/chamberState.ts";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createHallOfEchoesState,
  createPhase1State,
  enterLevelOneEntrance,
  enterPhase1Cave,
  growFirstTeleTree,
  HALL_OF_ECHOES_FRAGMENT_IDS,
  observeShadowWall,
  readAncientTablet,
  recordHallOfEchoFragment,
  recoverFirstChamberRelic,
} from "../src/cave/phase1Cave.ts";
import {
  savePhase1Checkpoint,
  type Phase1CheckpointSnapshot,
} from "../src/cave/phase1Checkpoint.ts";
import { syncPhase1ToChamberState } from "../src/cave/phase1Sync.ts";
import { parseQuestCatalog } from "../src/quests/questCatalog.ts";
import type { QuestProgressStorage } from "../src/quests/questProgress.ts";

const checkpointKey = "renzos-cave.phase1-checkpoint.v4";
const quests = parseQuestCatalog(
  readFileSync(new URL("../src/quests/quests.yaml", import.meta.url), "utf8")
);

function createScenarioReadyCheckpoint(): string {
  const values = new Map<string, string>();
  const storage: QuestProgressStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  let phase1State = claimPhase1GoldenBough(createPhase1State());
  phase1State = enterPhase1Cave(phase1State).state;
  phase1State = observeShadowWall(phase1State).state;
  phase1State = completeShadowWallChallenge(phase1State).state;
  phase1State = growFirstTeleTree(phase1State).state;
  phase1State = readAncientTablet(phase1State).state;
  phase1State = enterLevelOneEntrance(phase1State).state;
  phase1State = recoverFirstChamberRelic(phase1State).state;

  const hallOfEchoes = HALL_OF_ECHOES_FRAGMENT_IDS.reduce(
    (state, fragment) => recordHallOfEchoFragment(state, fragment).state,
    createHallOfEchoesState()
  );
  const snapshot: Phase1CheckpointSnapshot = {
    phase1State,
    caveState: syncPhase1ToChamberState(
      selectChamberState(initialCaveState, CAVE_CHAMBERS[1]),
      phase1State
    ),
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
  const saveError = savePhase1Checkpoint(storage, snapshot, quests);
  assert.equal(saveError, null);
  const serialized = values.get(checkpointKey);
  assert.ok(serialized);
  return serialized;
}

async function openReadyScenario(page: import("@playwright/test").Page) {
  const checkpoint = createScenarioReadyCheckpoint();
  await page.addInitScript(
    ({ key, serialized, marker }) => {
      if (window.sessionStorage.getItem(marker) === "seeded") return;
      window.localStorage.setItem(key, serialized);
      window.sessionStorage.setItem(marker, "seeded");
    },
    {
      key: checkpointKey,
      serialized: checkpoint,
      marker: "basin-evidence-review-seeded",
    }
  );
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const basinReview = page.getByRole("region", {
    name: "Basin Evidence Review",
  });
  await expect(basinReview).toBeVisible();
  return basinReview;
}

async function progressToReflection(
  basinReview: import("@playwright/test").Locator,
  assessment: RegExp = /Withhold judgment/
) {
  const trail = basinReview.getByRole("list", { name: "Investigation trail" });
  await expect(trail.locator('[aria-current="step"]')).toContainText("Briefing");
  await basinReview.getByRole("button", { name: "Begin investigation" }).click();
  await expect(trail.locator('[aria-current="step"]')).toContainText("Working idea");
  await basinReview
    .getByRole("radio", { name: "Upstream diversion" })
    .check();
  await basinReview
    .getByRole("button", { name: "Continue to the comparison rune" })
    .click();
  await expect(
    basinReview.getByRole("heading", { name: "The Rune of Comparison" })
  ).toBeVisible();
  await expect(basinReview).toContainText(
    "This rune places the local records side by side. It cannot reveal a cause the records do not contain, and it does not call a live simulator."
  );
  await basinReview.getByRole("button", { name: "Compare local records" }).click();
  await expect(trail.locator('[aria-current="step"]')).toContainText("Evidence");
  await expect(
    basinReview.getByRole("heading", { name: "Lay the records side by side" })
  ).toBeVisible();
  await expect(basinReview).toContainText(
    "Starting hypothesis: Upstream diversion"
  );
  await expect(basinReview).toContainText(
    "Fictional source claims and analysis"
  );
  await expect(
    basinReview.getByTestId("basin-claim-maintenance-was-scheduled")
  ).toContainText("reported observation");
  await expect(
    basinReview.getByTestId("basin-claim-water-status-not-established")
  ).toContainText("analysis");
  await expect(basinReview).toContainText(
    "Illustrative fixture outcomes — not live simulation results"
  );
  await expect(basinReview).toContainText(
    "A claim's category is not the same as your hypothesis."
  );
  const notebook = basinReview.getByRole("region", {
    name: "Investigation notebook",
  });
  await expect(notebook).toContainText("Selected evidence references: 0");
  const rumorClaim = basinReview.getByTestId("basin-claim-diversion-rumor");
  await rumorClaim.getByRole("button", { name: "Inspect source notes" }).click();
  const evidenceSelection = rumorClaim.getByRole("checkbox", {
    name: "Add this claim as an evidence reference",
  });
  await evidenceSelection.check();
  await expect(notebook).toContainText("Selected evidence references: 1");
  await expect(notebook).toContainText("unverified claim");
  await evidenceSelection.uncheck();
  await expect(notebook).toContainText("Selected evidence references: 0");
  await expect(notebook).not.toContainText("unverified claim");
  await evidenceSelection.check();
  await basinReview
    .getByRole("button", { name: "Continue to assessment" })
    .click();
  await expect(trail.locator('[aria-current="step"]')).toContainText("Revisit your view");
  await basinReview
    .getByRole("radio", { name: assessment })
    .check();
  await basinReview
    .getByRole("button", { name: "Continue to reflection or skip" })
    .click();
  const reflectionSection = basinReview.locator(
    'section[aria-labelledby="basin-reflection-title"]'
  );
  await expect(reflectionSection).toContainText("Assessment:");
  await expect(reflectionSection).toContainText("Current view:");
  await expect(reflectionSection).toContainText(
    "What evidence shaped your view? What remains uncertain? Reflection is optional, is never scored, and is not used to infer or diagnose anything about you."
  );
}

test("saves the Basin reflection without changing Cave progression", async ({
  page,
}) => {
  const externalRequests = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !["127.0.0.1", "localhost"].includes(url.hostname)
    ) {
      externalRequests.add(url.href);
    }
  });

  const basinReview = await openReadyScenario(page);
  await expect(basinReview).toContainText(
    "One source note claims a maintenance notice was published before the reporting gap, but the fixture lacks the source payload and a verifiable gap timestamp, so that sequence cannot be independently checked."
  );
  await expect(basinReview).toContainText(
    /Confidence values are fixture annotations, not calibrated probabilities/
  );
  await basinReview
    .getByText("Open fictional source notes and evidence preview")
    .click();
  await expect(
    basinReview.getByText("unverified claim: An unverified rumor")
  ).toBeVisible();
  await expect(
    basinReview.getByText(
      "Whether water availability changed; the fictional reports do not establish a diversion."
    )
  ).toBeVisible();
  const before = await page.evaluate((key) => {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as Record<string, unknown>) : null;
  }, checkpointKey);
  expect(before).not.toBeNull();
  await progressToReflection(basinReview);
  await basinReview
    .getByLabel("Your reflection (saved only in this browser)")
    .fill(
      "The reports support missed telemetry and scheduled maintenance; the diversion remains unverified."
    );
  await basinReview
    .getByRole("button", { name: "Save reflection only" })
    .click();

  await expect(
    basinReview.getByRole("heading", { name: "Review complete" })
  ).toBeVisible();
  await expect(
    basinReview.getByRole("list", { name: "Investigation trail" })
      .locator('[aria-current="step"]')
  ).toHaveCount(0);
  await expect(
    basinReview.getByText(
      "Reflection saved to the local Cave checkpoint. No quest, XP, Hall fragment, or TELE-TREE state was changed by this review."
    )
  ).toBeVisible();
  const after = await page.evaluate((key) => {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as Record<string, unknown>) : null;
  }, checkpointKey);
  assert.ok(before);
  assert.ok(after);
  const { scenarioLearningRecord: previousRecord, ...previousCheckpoint } = before;
  const { scenarioLearningRecord: savedRecord, ...savedCheckpoint } = after;
  expect(savedCheckpoint).toEqual(previousCheckpoint);
  expect(savedRecord).toMatchObject({
    selectedClaimId: "diversion-rumor",
    reflection:
      "The reports support missed telemetry and scheduled maintenance; the diversion remains unverified.",
  });
  expect(savedRecord).not.toEqual(previousRecord);
  expect([...externalRequests]).toEqual([]);

  await page.reload({ waitUntil: "domcontentloaded" });
  const restoredReview = page.getByRole("region", {
    name: "Basin Evidence Review",
  });
  await expect(
    restoredReview.getByRole("button", { name: "Begin investigation" })
  ).toBeVisible();
  await page
    .getByText("Existing Scenario Reflection v1 (checkpointed progression)")
    .click();
  const scenarioRoom = page.getByRole("region", {
    name: "Scenario Evidence Chamber",
  });
  await expect(scenarioRoom).toContainText(
    "not a verified reporting-gap time"
  );
  const scenarioQuest = page
    .getByRole("region", { name: "Quest Journal" })
    .locator('[data-quest-id="scenario-evidence-review"]');
  await expect(scenarioQuest).toHaveAttribute(
    "data-quest-status",
    "available"
  );
  await expect(
    page.getByLabel(
      "Your reflection (saved only in this browser; never sent to simulation modules)"
    )
  ).toHaveValue(
    "The reports support missed telemetry and scheduled maintenance; the diversion remains unverified."
  );
  await expect(
    page.getByRole("button", { name: "Check evidence" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Save Reflection" }).click();
  await expect(scenarioQuest).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
});

test("shows checkpoint save failures without claiming completion", async ({
  page,
}) => {
  const basinReview = await openReadyScenario(page);
  const checkpointBeforeSave = await page.evaluate((key) => {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as Record<string, unknown>) : null;
  }, checkpointKey);
  expect(checkpointBeforeSave).not.toBeNull();
  await progressToReflection(basinReview);
  await basinReview
    .getByLabel("Your reflection (saved only in this browser)")
    .fill("I inspected the unverified claim, but the record save will fail.");

  await page.evaluate((key) => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (storageKey, value) {
      if (storageKey === key) {
        throw new DOMException("Storage unavailable", "QuotaExceededError");
      }
      originalSetItem.call(this, storageKey, value);
    };
  }, checkpointKey);

  await basinReview
    .getByRole("button", { name: "Save reflection only" })
    .click();
  await expect(
    basinReview.getByRole("alert")
  ).toHaveText(
    "The reflection could not be saved. No review or progression state was advanced."
  );
  await expect(
    basinReview.getByRole("heading", { name: "Reflect—or continue" })
  ).toBeVisible();
  const after = await page.evaluate((key) => {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as Record<string, unknown>) : null;
  }, checkpointKey);
  expect(after?.completedQuestIds).toEqual(
    checkpointBeforeSave?.completedQuestIds
  );
  expect(after?.xp).toBe(checkpointBeforeSave?.xp);
  expect(after?.scenarioLearningRecord).toEqual(
    checkpointBeforeSave?.scenarioLearningRecord
  );
});

test("leaving early and skipping reflection do not change the checkpoint", async ({
  page,
}) => {
  const basinReview = await openReadyScenario(page);
  const checkpointBefore = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    checkpointKey
  );
  expect(checkpointBefore).not.toBeNull();

  await basinReview.getByRole("button", { name: "Begin investigation" }).click();
  await basinReview.getByRole("radio", { name: "Upstream diversion" }).check();
  await basinReview.getByRole("button", { name: "Leave review" }).click();
  await expect(
    basinReview.getByRole("heading", { name: "Review left for later" })
  ).toBeVisible();
  expect(await page.evaluate(
    (key) => window.localStorage.getItem(key),
    checkpointKey
  )).toBe(checkpointBefore);

  await basinReview.getByRole("button", { name: "Start review" }).click();
  for (const assessment of [/^Keep/, /Withhold judgment/]) {
    await progressToReflection(basinReview, assessment);
    await basinReview.getByRole("button", { name: "Skip reflection" }).click();
    await expect(
      basinReview.getByRole("heading", { name: "Review complete" })
    ).toBeVisible();
    await expect(basinReview.getByRole("status")).toContainText(
      "No reflection was saved."
    );
    expect(await page.evaluate(
      (key) => window.localStorage.getItem(key),
      checkpointKey
    )).toBe(checkpointBefore);
    await basinReview.getByRole("button", { name: "Start another review" }).click();
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    basinReview.getByRole("button", { name: "Begin investigation" })
  ).toBeVisible();
  expect(await page.evaluate(
    (key) => window.localStorage.getItem(key),
    checkpointKey
  )).toBe(checkpointBefore);
});
