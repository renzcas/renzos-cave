export type Phase1StepId =
  | "landfall"
  | "golden-bough"
  | "cave-entrance"
  | "shadow-wall"
  | "first-tele-tree"
  | "warm-waters"
  | "level-one-entrance"
  | "level-one-chamber";

export interface TeleTreeBranch {
  id: string;
  title: string;
  chain: readonly ["Observation", "Shadow", "Belief"];
  relic: string;
  insight: string;
}

export const HALL_OF_ECHOES_FRAGMENT_IDS = [
  "observation",
  "memory",
  "pattern",
] as const;
export type HallOfEchoFragmentId =
  (typeof HALL_OF_ECHOES_FRAGMENT_IDS)[number];

export interface HallOfEchoesState {
  recordedFragments: HallOfEchoFragmentId[];
  civilizationFragmentII: boolean;
  xpAwarded: boolean;
}

export interface HallOfEchoFragmentResult {
  state: HallOfEchoesState;
  newlyRecorded: boolean;
  newlyCompleted: boolean;
  xpReward: number;
}

export function createHallOfEchoesState(): HallOfEchoesState {
  return {
    recordedFragments: [],
    civilizationFragmentII: false,
    xpAwarded: false,
  };
}

export function recordHallOfEchoFragment(
  state: HallOfEchoesState,
  fragment: HallOfEchoFragmentId
): HallOfEchoFragmentResult {
  if (state.recordedFragments.includes(fragment)) {
    return {
      state,
      newlyRecorded: false,
      newlyCompleted: false,
      xpReward: 0,
    };
  }

  const fragmentIndex = HALL_OF_ECHOES_FRAGMENT_IDS.indexOf(fragment);
  const missingPrerequisite =
    fragmentIndex > 0 &&
    HALL_OF_ECHOES_FRAGMENT_IDS
      .slice(0, fragmentIndex)
      .some((id) => !state.recordedFragments.includes(id));

  if (missingPrerequisite) {
    return {
      state,
      newlyRecorded: false,
      newlyCompleted: false,
      xpReward: 0,
    };
  }

  const recordedFragments = [...state.recordedFragments, fragment];
  const complete = HALL_OF_ECHOES_FRAGMENT_IDS.every((id) =>
    recordedFragments.includes(id)
  );
  const hasCivilizationFragmentII = state.civilizationFragmentII;
  const newlyCompleted = complete && !hasCivilizationFragmentII;
  const xpReward = newlyCompleted && !state.xpAwarded ? 100 : 0;

  return {
    state: {
      recordedFragments,
      civilizationFragmentII: hasCivilizationFragmentII || complete,
      xpAwarded: state.xpAwarded || xpReward > 0,
    },
    newlyRecorded: true,
    newlyCompleted,
    xpReward,
  };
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
  ancientTabletRead: boolean;
  enteredLevelOne: boolean;
  firstChamberRelicRecovered: boolean;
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
    ancientTabletRead: false,
    enteredLevelOne: false,
    firstChamberRelicRecovered: false,
  };
}

function currentProgressStep(state: Phase1State): Phase1StepId {
  if (state.firstChamberRelicRecovered) return "level-one-chamber";
  if (state.enteredLevelOne) return "level-one-entrance";
  if (state.ancientTabletRead) return "warm-waters";
  if (state.teleTreeBranches.length > 0) return "first-tele-tree";
  if (state.shadowWallObserved) return "shadow-wall";
  if (state.enteredCave) return "cave-entrance";
  if (state.hasGoldenBough) return "golden-bough";
  return "landfall";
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

  if (state.enteredCave) {
    return {
      state,
      entered: false,
      message: "You are already inside the Cave.",
    };
  }

  return {
    entered: true,
    message: "Warm air rises from below.\n\nThe gate parts.\n\nYou enter the Cave of Shadows.",
    state: {
      ...state,
      enteredCave: true,
      step: state.enteredCave ? state.step : "cave-entrance",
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
      step: currentProgressStep({ ...state, shadowWallObserved: true }),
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
      step: currentProgressStep({ ...state, teleTreeBranches: [firstBranch] }),
      teleTreeBranches: alreadyGrown
        ? state.teleTreeBranches
        : [...state.teleTreeBranches, firstBranch],
    },
  };
}

export function isPhase2Unlocked(teleTreeLevel: number): boolean {
  return teleTreeLevel >= 1;
}

export function readAncientTablet(state: Phase1State): {
  state: Phase1State;
  read: boolean;
  newlyRead: boolean;
  message: string;
} {
  if (state.teleTreeBranches.length === 0) {
    return {
      state,
      read: false,
      newlyRead: false,
      message: "Grow the first TELE-TREE branch to open the Warm Waters passage.",
    };
  }

  if (state.ancientTabletRead) {
    return {
      state,
      read: true,
      newlyRead: false,
      message: "The Ancient Tablet is already recorded in your journal.",
    };
  }

  return {
    state: { ...state, ancientTabletRead: true, step: "warm-waters" },
    read: true,
    newlyRead: true,
    message: "The First Civilization Fragment is recorded in your journal.",
  };
}

export function enterLevelOneEntrance(state: Phase1State): {
  state: Phase1State;
  entered: boolean;
  message: string;
} {
  if (!state.ancientTabletRead) {
    return {
      state,
      entered: false,
      message: "Read the Ancient Tablet to reveal the Level 1 entrance.",
    };
  }

  if (state.enteredLevelOne) {
    return {
      state,
      entered: false,
      message: "The Level 1 entrance is open. The labyrinth beyond is not built yet.",
    };
  }

  return {
    state: {
      ...state,
      enteredLevelOne: true,
      step: "level-one-entrance",
    },
    entered: true,
    message: "The Level 1 entrance is open. The labyrinth beyond is not built yet.",
  };
}

export function recoverFirstChamberRelic(state: Phase1State): {
  state: Phase1State;
  recovered: boolean;
  message: string;
} {
  if (!state.enteredLevelOne) {
    return {
      state,
      recovered: false,
      message: "Enter the Level 1 doorway before searching for its relic.",
    };
  }

  if (state.firstChamberRelicRecovered) {
    return {
      state,
      recovered: false,
      message: "The Resonance Shard is already recorded in your Quest Journal.",
    };
  }

  const nextState = {
    ...state,
    firstChamberRelicRecovered: true,
  };
  return {
    state: {
      ...nextState,
      step: currentProgressStep(nextState),
    },
    recovered: true,
    message:
      "The Resonance Shard hums in your hands. The first chamber records a world that ended before the Cave began.",
  };
}
