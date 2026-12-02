import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { initialCaveState } from "../cave/chamberState.ts";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createPhase1State,
  enterPhase1Cave,
  growFirstTeleTree,
  isPhase2Unlocked,
  observeShadowWall,
} from "../cave/phase1Cave.ts";
import { syncPhase1ToChamberState } from "../cave/phase1Sync.ts";

describe("Phase 1 Flow & Phase 2 Unlock", () => {
  it("keeps Phase 2 locked while teleTreeBranches is empty", () => {
    const phase = createPhase1State();
    assert.equal(phase.teleTreeBranches.length, 0);
    assert.equal(isPhase2Unlocked(phase.teleTreeBranches.length), false);
  });

  it("walks full Phase 1 sequence and unlocks Phase 2 when first TELE-TREE grows", () => {
    let phase = createPhase1State();
    let chamber = syncPhase1ToChamberState(initialCaveState, phase);
    assert.equal(chamber.goldenBoughClaimed, false);

    phase = claimPhase1GoldenBough(phase);
    chamber = syncPhase1ToChamberState(chamber, phase);
    assert.equal(chamber.goldenBoughClaimed, true);

    phase = enterPhase1Cave(phase).state;
    chamber = syncPhase1ToChamberState(chamber, phase);
    assert.equal(phase.enteredCave, true);

    phase = observeShadowWall(phase).state;
    assert.equal(phase.shadowWallObserved, true);
    assert.equal(phase.teleTreeBranches.length, 0);

    const prematureGrowth = growFirstTeleTree(phase);
    assert.equal(prematureGrowth.unlocked, false);
    assert.match(prematureGrowth.message, /Complete the Shadow Wall challenge/);

    phase = completeShadowWallChallenge(phase).state;
    phase = growFirstTeleTree(phase).state;
    chamber = syncPhase1ToChamberState(chamber, phase);
    assert.equal(phase.teleTreeBranches.length, 1);
    assert.equal(isPhase2Unlocked(phase.teleTreeBranches.length), true);
  });

  it("only prepares the TELE-TREE after the Shadow Wall challenge is complete", () => {
    const beforeEntry = completeShadowWallChallenge(createPhase1State());
    assert.equal(beforeEntry.completed, false);

    const entered = enterPhase1Cave(
      claimPhase1GoldenBough(createPhase1State())
    ).state;
    const observed = observeShadowWall(entered).state;
    const completed = completeShadowWallChallenge(observed);

    assert.equal(completed.completed, true);
    assert.equal(completed.newlyCompleted, true);
    assert.equal(completed.state.shadowWallChallengeCompleted, true);
    assert.equal(
      completeShadowWallChallenge(completed.state).newlyCompleted,
      false
    );
  });
});
