import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { initialCaveState } from "../cave/chamberState.ts";
import {
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createPhase1State,
  enterPhase1Cave,
  growFirstTeleTree,
  observeShadowWall,
} from "../cave/phase1Cave.ts";
import { syncPhase1ToChamberState } from "../cave/phase1Sync.ts";

describe("Phase 1 Sync & Steps", () => {
  it("starts at landfall", () => {
    const state = createPhase1State();
    assert.equal(state.step, "landfall");
    assert.equal(state.hasGoldenBough, false);
    assert.equal(state.enteredCave, false);
    assert.equal(state.teleTreeBranches.length, 0);
  });

  it("claims the golden bough", () => {
    const next = claimPhase1GoldenBough(createPhase1State());
    assert.equal(next.hasGoldenBough, true);
    assert.equal(next.caveUnlocked, true);
  });

  it("blocks cave entry before golden bough", () => {
    const result = enterPhase1Cave(createPhase1State());
    assert.equal(result.entered, false);
  });

  it("allows cave entry when golden bough is owned", () => {
    const state = claimPhase1GoldenBough(createPhase1State());
    const result = enterPhase1Cave(state);
    assert.equal(result.entered, true);
    assert.equal(result.state.enteredCave, true);
  });

  it("observes shadow wall before growing first tele tree branch", () => {
    const entered = enterPhase1Cave(claimPhase1GoldenBough(createPhase1State())).state;
    const prematureTree = growFirstTeleTree(entered);
    assert.equal(prematureTree.unlocked, false);

    const observed = observeShadowWall(entered);
    assert.equal(observed.observed, true);
    assert.equal(observed.state.shadowWallObserved, true);

    const beforeChallenge = growFirstTeleTree(observed.state);
    assert.equal(beforeChallenge.unlocked, false);

    const challenged = completeShadowWallChallenge(observed.state);
    assert.equal(challenged.completed, true);
    const grown = growFirstTeleTree(challenged.state);
    assert.equal(grown.unlocked, true);
    assert.equal(grown.state.teleTreeBranches.length, 1);
  });

  it("syncs phase1 progress and tele tree branch into CaveWorldState", () => {
    const bough = claimPhase1GoldenBough(createPhase1State());
    const syncedBough = syncPhase1ToChamberState(initialCaveState, bough);
    assert.equal(syncedBough.goldenBoughClaimed, true);
    assert.equal(syncedBough.lastSource, "phase-1-sync");

    const entered = enterPhase1Cave(bough).state;
    const observed = observeShadowWall(entered).state;
    const challenged = completeShadowWallChallenge(observed).state;
    const grown = growFirstTeleTree(challenged).state;
    const syncedGrown = syncPhase1ToChamberState(syncedBough, grown);
    assert.equal(syncedGrown.goldenBoughClaimed, true);
    assert.ok(syncedGrown.ecology >= 40);
  });
});
