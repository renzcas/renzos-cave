import type { CaveWorldState } from "./chamberState";
import type { Phase1State } from "./phase1Cave";

export function syncPhase1ToChamberState(
  chamber: CaveWorldState,
  phase1: Phase1State
): CaveWorldState {
  const hasBough = chamber.goldenBoughClaimed || phase1.hasGoldenBough;
  const hasTree = phase1.teleTreeBranches.length >= 1;

  let nextTension = chamber.tension;
  let nextEcology = chamber.ecology;

  if (phase1.enteredCave) {
    nextTension = Math.max(nextTension, 35);
  }
  if (phase1.shadowWallObserved) {
    nextTension = Math.max(nextTension, 45);
  }
  if (hasTree) {
    nextEcology = Math.max(nextEcology, 40);
  }

  return {
    ...chamber,
    goldenBoughClaimed: hasBough,
    tension: nextTension,
    ecology: nextEcology,
    lastSource: "phase-1-sync",
  };
}
