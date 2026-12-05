import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createPhase1State,
  enterPhase1Cave,
  growFirstTeleTree,
  growTeleTreeBranch,
  observeShadowWall,
  type TeleTreeBranchGrowthRequest,
} from "../cave/phase1Cave.ts";

const request = {
  branchId: "reflection",
  source: "scenario-event" as const,
  scenarioId: "evt-basin-resilience-01",
  reflectionId: "separate-evidence-from-inference",
  patternRef: "hall-of-echoes.pattern",
  createdAt: "2026-12-03T00:30:00Z",
} as const;

function createRootTreeState() {
  let state = claimPhase1GoldenBough(createPhase1State());
  state = enterPhase1Cave(state).state;
  state = observeShadowWall(state).state;
  state = completeShadowWallChallenge(state).state;
  return growFirstTeleTree(state).state;
}

describe("TELE-TREE Reflection Branch", () => {
  it("does not grow before the Phase 1 root exists", () => {
    const state = createPhase1State();
    const result = growTeleTreeBranch(state, request, {
      reflectionCompleted: true,
      hallPatternRecorded: true,
    });

    assert.equal(result.success, false);
    assert.equal(result.reason, "ROOT_NOT_UNLOCKED");
    assert.equal(result.newlyCreated, false);
    assert.equal(result.state, state);
    assert.equal(state.teleTreeBranches.length, 0);
  });

  it("requires a saved reflection and the Hall Pattern", () => {
    const state = createRootTreeState();
    const missingReflection = growTeleTreeBranch(state, request, {
      reflectionCompleted: false,
      hallPatternRecorded: true,
    });
    const missingPattern = growTeleTreeBranch(state, request, {
      reflectionCompleted: true,
      hallPatternRecorded: false,
    });

    assert.equal(missingReflection.reason, "REFLECTION_NOT_COMPLETE");
    assert.equal(missingReflection.state, state);
    assert.equal(missingPattern.reason, "PATTERN_NOT_RECORDED");
    assert.equal(missingPattern.state, state);
    assert.equal(state.teleTreeBranches.length, 1);
  });

  it("grows a provenance-tagged branch without changing the existing root", () => {
    const state = createRootTreeState();
    const root = state.teleTreeBranches[0];
    const result = growTeleTreeBranch(state, request, {
      reflectionCompleted: true,
      hallPatternRecorded: true,
    });

    assert.equal(result.success, true);
    assert.equal(result.newlyCreated, true);
    assert.equal(result.reason, undefined);
    assert.deepEqual(result.state.teleTreeBranches[0], root);
    assert.deepEqual(result.branch, {
      id: "reflection",
      title: "Reflection Branch: Evidence into Understanding",
      chain: ["Observation", "Shadow", "Belief"],
      relic: "Evidence Chronicle",
      insight:
        "Compare the evidence, preserve uncertainty, and reflect before drawing a conclusion.",
      source: "scenario-event",
      scenarioId: "evt-basin-resilience-01",
      reflectionId: "separate-evidence-from-inference",
      patternRef: "hall-of-echoes.pattern",
      createdAt: "2026-12-03T00:30:00Z",
      unlocked: true,
      reflectionCompleted: true,
      hallPatternCompleted: true,
    });
  });

  it("treats a replay as successful without duplicating the branch", () => {
    const state = createRootTreeState();
    const first = growTeleTreeBranch(state, request, {
      reflectionCompleted: true,
      hallPatternRecorded: true,
    });
    const replay = growTeleTreeBranch(first.state, request, {
      reflectionCompleted: false,
      hallPatternRecorded: false,
    });

    assert.equal(replay.success, true);
    assert.equal(replay.newlyCreated, false);
    assert.equal(replay.reason, "BRANCH_ALREADY_EXISTS");
    assert.equal(replay.state.teleTreeBranches.length, 2);
    assert.equal(replay.state, first.state);

    const rootRemoved = {
      ...first.state,
      teleTreeBranches: first.state.teleTreeBranches.filter(
        (branch) => branch.id !== "root-belief-branch"
      ),
    };
    const replayWithoutRoot = growTeleTreeBranch(rootRemoved, request, {
      reflectionCompleted: false,
      hallPatternRecorded: false,
    });
    assert.equal(replayWithoutRoot.success, false);
    assert.equal(replayWithoutRoot.reason, "ROOT_NOT_UNLOCKED");
    assert.equal(replayWithoutRoot.state, rootRemoved);
  });

  it("rejects malformed branch requests without changing tree state", () => {
    const state = createRootTreeState();
    const result = growTeleTreeBranch(
      state,
      { ...request, scenarioId: "not-an-event" },
      { reflectionCompleted: true, hallPatternRecorded: true }
    );
    const invalidBranchId = {
      ...request,
      branchId: "unexpected",
    } as unknown as TeleTreeBranchGrowthRequest;
    const invalidBranch = growTeleTreeBranch(state, invalidBranchId, {
      reflectionCompleted: true,
      hallPatternRecorded: true,
    });

    assert.equal(result.success, false);
    assert.equal(result.reason, "INVALID_REQUEST");
    assert.equal(result.state, state);
    assert.equal(invalidBranch.success, false);
    assert.equal(invalidBranch.reason, "INVALID_REQUEST");
    assert.equal(invalidBranch.state, state);
  });
});
