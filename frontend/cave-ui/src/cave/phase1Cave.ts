export type Phase1StepId =
  | "landfall"
  | "golden-bough"
  | "cave-entrance"
  | "shadow-wall"
  | "first-tele-tree";

export interface TeleTreeBranch {
  id: string;
  title: string;
  chain: readonly ["Observation", "Shadow", "Belief"];
  relic: string;
  insight: string;
}

export interface Phase1State {
  step: Phase1StepId;
  hasLanded: boolean;
  hasGoldenBough: boolean;
  caveUnlocked: boolean;
  enteredCave: boolean;
  shadowWallObserved: boolean;
  shadowWallChallengeCompleted: boolean;
  teleTreeBranches: TeleTreeBranch[];
}

export function createPhase1State(): Phase1State {
  return {
    step: "landfall",
    hasLanded: true,
    hasGoldenBough: false,
    caveUnlocked: false,
    enteredCave: false,
    shadowWallObserved: false,
    shadowWallChallengeCompleted: false,
    teleTreeBranches: [],
  };
}

export function claimPhase1GoldenBough(state: Phase1State): Phase1State {
  return {
    ...state,
    hasGoldenBough: true,
    caveUnlocked: true,
    step: state.enteredCave ? state.step : "golden-bough",
  };
}

export function enterPhase1Cave(state: Phase1State): {
  state: Phase1State;
  entered: boolean;
  message: string;
} {
  if (!state.hasGoldenBough || !state.caveUnlocked) {
    return {
      state,
      entered: false,
      message: "Find the Golden Bough first so the stone gate opens.",
    };
  }

  return {
    entered: true,
    message: "Warm air rises from below.\n\nThe gate parts.\n\nYou enter the Cave of Shadows.",
    state: {
      ...state,
      enteredCave: true,
      step: "cave-entrance",
    },
  };
}

export function observeShadowWall(state: Phase1State): {
  state: Phase1State;
  observed: boolean;
  message: string;
} {
  if (!state.enteredCave) {
    return {
      state,
      observed: false,
      message: "Enter the Cave first before looking at the Shadow Wall.",
    };
  }

  return {
    observed: true,
    message: "Shadows move across the wall.\n\nAre they reality?\n\nOr merely reflections?",
    state: {
      ...state,
      shadowWallObserved: true,
      step: state.teleTreeBranches.length > 0 ? "first-tele-tree" : "shadow-wall",
    },
  };
}

export function completeShadowWallChallenge(state: Phase1State): {
  state: Phase1State;
  completed: boolean;
  newlyCompleted: boolean;
  message: string;
} {
  const observation = state.shadowWallObserved
    ? { state, observed: true, message: "" }
    : observeShadowWall(state);
  if (!observation.observed) {
    return {
      state: observation.state,
      completed: false,
      newlyCompleted: false,
      message: observation.message,
    };
  }

  if (state.shadowWallChallengeCompleted) {
    return {
      state: observation.state,
      completed: true,
      newlyCompleted: false,
      message: "The Shadow Wall challenge is already complete.",
    };
  }

  return {
    state: {
      ...observation.state,
      shadowWallChallengeCompleted: true,
    },
    completed: true,
    newlyCompleted: true,
    message: "Approach the glowing TELE-TREE seed and press E to grow its first branch.",
  };
}

export function growFirstTeleTree(
  state: Phase1State,
  relic = "Mirror of Belief"
): {
  state: Phase1State;
  unlocked: boolean;
  message: string;
} {
  if (!state.enteredCave) {
    return {
      state,
      unlocked: false,
      message: "Enter the Cave first before growing your TELE-TREE.",
    };
  }

  if (!state.shadowWallObserved) {
    return {
      state,
      unlocked: false,
      message: "Observe the Shadow Wall first so beliefs can be examined.",
    };
  }

  if (!state.shadowWallChallengeCompleted) {
    return {
      state,
      unlocked: false,
      message: "Complete the Shadow Wall challenge before growing the TELE-TREE.",
    };
  }

  const alreadyGrown = state.teleTreeBranches.some(
    (b) => b.id === "root-belief-branch"
  );

  const firstBranch: TeleTreeBranch = {
    id: "root-belief-branch",
    title: "Root Branch: Shadows vs. Reality",
    chain: ["Observation", "Shadow", "Belief"],
    relic,
    insight: "The first TELE-TREE branch appears.\n\nObservation\n↓\nShadow\n↓\nBelief",
  };

  return {
    unlocked: true,
    message: "The first TELE-TREE branch appears.\n\nObservation\n↓\nShadow\n↓\nBelief",
    state: {
      ...state,
      shadowWallObserved: true,
      step: "first-tele-tree",
      teleTreeBranches: alreadyGrown
        ? state.teleTreeBranches
        : [...state.teleTreeBranches, firstBranch],
    },
  };
}

export function isPhase2Unlocked(teleTreeLevel: number): boolean {
  return teleTreeLevel >= 1;
}
