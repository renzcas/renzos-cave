import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { initialCaveState } from "../cave/chamberState.ts";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createPhase1State,
  enterLevelOneEntrance,
  enterPhase1Cave,
  growFirstTeleTree,
  isPhase2Unlocked,
  observeShadowWall,
  recoverFirstChamberRelic,
  readAncientTablet,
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
    assert.equal(enterPhase1Cave(phase).entered, false);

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

  it("records the Ancient Tablet only after the first TELE-TREE branch grows", () => {
    const locked = readAncientTablet(createPhase1State());
    assert.equal(locked.read, false);

    let phase = enterPhase1Cave(
      claimPhase1GoldenBough(createPhase1State())
    ).state;
    phase = observeShadowWall(phase).state;
    phase = completeShadowWallChallenge(phase).state;
    phase = growFirstTeleTree(phase).state;

    const read = readAncientTablet(phase);
    assert.equal(read.read, true);
    assert.equal(read.newlyRead, true);
    assert.equal(read.state.ancientTabletRead, true);
    assert.equal(read.state.step, "warm-waters");
    assert.equal(readAncientTablet(read.state).newlyRead, false);
  });

  it("does not record the Ancient Tablet before the Shadow Wall route is complete", () => {
    const entered = enterPhase1Cave(
      claimPhase1GoldenBough(createPhase1State())
    ).state;
    const observed = observeShadowWall(entered).state;
    const blocked = readAncientTablet(observed);

    assert.equal(blocked.read, false);
    assert.equal(blocked.state.ancientTabletRead, false);
    assert.match(blocked.message, /Grow the first TELE-TREE branch/);
  });

  it("opens the Level 1 entrance only after the Ancient Tablet is recorded", () => {
    const locked = enterLevelOneEntrance(createPhase1State());
    assert.equal(locked.entered, false);
    assert.match(locked.message, /Read the Ancient Tablet/);

    const ready = enterLevelOneEntrance(createLevelOnePhase());
    assert.equal(ready.entered, true);
    assert.equal(ready.state.enteredLevelOne, true);
    assert.equal(ready.state.step, "level-one-entrance");
    assert.equal(enterLevelOneEntrance(ready.state).entered, false);
  });

  it("recovers the first chamber relic once after entering Level 1", () => {
    const outside = createLevelOnePhase();
    assert.equal(recoverFirstChamberRelic(outside).recovered, false);

    const entered = enterLevelOneEntrance(outside).state;
    const recovered = recoverFirstChamberRelic(entered);
    assert.equal(recovered.recovered, true);
    assert.equal(recovered.state.firstChamberRelicRecovered, true);
    assert.equal(recovered.state.step, "level-one-chamber");
    assert.equal(recoverFirstChamberRelic(recovered.state).recovered, false);
  });
});

function createLevelOnePhase() {
  let phase = claimPhase1GoldenBough(createPhase1State());
  phase = enterPhase1Cave(phase).state;
  phase = observeShadowWall(phase).state;
  phase = completeShadowWallChallenge(phase).state;
  phase = growFirstTeleTree(phase).state;
  return readAncientTablet(phase).state;
}
