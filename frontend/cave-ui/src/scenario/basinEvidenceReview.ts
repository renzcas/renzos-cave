import { scenarioEventFixture } from "./scenarioContracts.ts";

export const basinHypotheses = [
  {
    id: "planned-maintenance",
    label: "Planned maintenance",
  },
  {
    id: "hardware-failure",
    label: "Hardware failure",
  },
  {
    id: "communications-loss",
    label: "Communications loss",
  },
  {
    id: "upstream-diversion",
    label: "Upstream diversion",
  },
  {
    id: "insufficient-evidence",
    label: "Not enough evidence yet",
  },
] as const;

export type BasinHypothesisId = (typeof basinHypotheses)[number]["id"];

export type BasinAssessment = "keep" | "revise" | "qualify" | "withhold";

export type BasinReviewPhase =
  | "briefing"
  | "hypothesis"
  | "tool"
  | "evidence"
  | "assessment"
  | "reflection"
  | "complete"
  | "skipped";

export interface BasinEvidenceReviewState {
  phase: BasinReviewPhase;
  startingHypothesis: BasinHypothesisId | null;
  finalHypothesis: BasinHypothesisId | null;
  assessment: BasinAssessment | null;
  inspectedClaimIds: string[];
  selectedEvidenceClaimIds: string[];
  reflection: string;
  reflectionSaved: boolean;
}

export type BasinEvidenceReviewAction =
  | { type: "begin" }
  | { type: "choose-hypothesis"; hypothesisId: BasinHypothesisId }
  | { type: "continue-to-tool" }
  | { type: "select-comparison" }
  | { type: "inspect-claim"; claimId: string }
  | { type: "toggle-evidence"; claimId: string; selected: boolean }
  | { type: "continue-to-assessment" }
  | {
      type: "assess";
      assessment: BasinAssessment;
      revisedHypothesis?: BasinHypothesisId;
    }
  | { type: "set-reflection"; reflection: string }
  | { type: "skip-reflection" }
  | { type: "reflection-saved" }
  | { type: "skip-review" };

const hypothesisIds = new Set<string>(
  basinHypotheses.map((hypothesis) => hypothesis.id)
);
const claimIds = new Set(
  scenarioEventFixture.claims.map((claim) => claim.claim_id)
);

export function createBasinEvidenceReviewState(): BasinEvidenceReviewState {
  return {
    phase: "briefing",
    startingHypothesis: null,
    finalHypothesis: null,
    assessment: null,
    inspectedClaimIds: [],
    selectedEvidenceClaimIds: [],
    reflection: "",
    reflectionSaved: false,
  };
}

function requirePhase(
  state: BasinEvidenceReviewState,
  ...phases: BasinReviewPhase[]
): void {
  if (!phases.includes(state.phase)) {
    throw new Error(`This action is not available during ${state.phase}.`);
  }
}

function requireKnownClaim(claimId: string): void {
  if (!claimIds.has(claimId)) {
    throw new Error("The selected claim is not part of the Basin fixture.");
  }
}

export function transitionBasinEvidenceReview(
  state: BasinEvidenceReviewState,
  action: BasinEvidenceReviewAction
): BasinEvidenceReviewState {
  switch (action.type) {
    case "begin":
      requirePhase(state, "briefing");
      return { ...state, phase: "hypothesis" };

    case "choose-hypothesis":
      requirePhase(state, "hypothesis");
      if (!hypothesisIds.has(action.hypothesisId)) {
        throw new Error("Choose a hypothesis from the available options.");
      }
      return {
        ...state,
        startingHypothesis: action.hypothesisId,
        finalHypothesis: action.hypothesisId,
      };

    case "continue-to-tool":
      requirePhase(state, "hypothesis");
      if (!state.startingHypothesis) {
        throw new Error("Choose a working hypothesis before continuing.");
      }
      return { ...state, phase: "tool" };

    case "select-comparison":
      requirePhase(state, "tool");
      return { ...state, phase: "evidence" };

    case "inspect-claim":
      requirePhase(state, "evidence");
      requireKnownClaim(action.claimId);
      return state.inspectedClaimIds.includes(action.claimId)
        ? state
        : {
            ...state,
            inspectedClaimIds: [...state.inspectedClaimIds, action.claimId],
          };

    case "toggle-evidence":
      requirePhase(state, "evidence");
      requireKnownClaim(action.claimId);
      if (
        action.selected &&
        !state.inspectedClaimIds.includes(action.claimId)
      ) {
        throw new Error("Inspect a claim before adding it as evidence.");
      }
      return {
        ...state,
        selectedEvidenceClaimIds: action.selected
          ? state.selectedEvidenceClaimIds.includes(action.claimId)
            ? state.selectedEvidenceClaimIds
            : [...state.selectedEvidenceClaimIds, action.claimId]
          : state.selectedEvidenceClaimIds.filter(
              (claimId) => claimId !== action.claimId
            ),
      };

    case "continue-to-assessment":
      requirePhase(state, "evidence");
      if (state.selectedEvidenceClaimIds.length === 0) {
        throw new Error("Inspect and select at least one evidence reference.");
      }
      return { ...state, phase: "assessment" };

    case "assess": {
      requirePhase(state, "assessment");
      if (!state.startingHypothesis) {
        throw new Error("The review has no starting hypothesis to assess.");
      }
      if (
        action.assessment === "revise" &&
        (!action.revisedHypothesis ||
          !hypothesisIds.has(action.revisedHypothesis) ||
          action.revisedHypothesis === state.startingHypothesis)
      ) {
        throw new Error("Choose a different hypothesis to record a revision.");
      }
      let finalHypothesis: BasinHypothesisId;
      if (action.assessment === "withhold") {
        finalHypothesis = "insufficient-evidence";
      } else if (action.assessment === "revise") {
        const revisedHypothesis = action.revisedHypothesis;
        if (!revisedHypothesis) {
          throw new Error("Choose a different hypothesis to record a revision.");
        }
        finalHypothesis = revisedHypothesis;
      } else {
        finalHypothesis = state.startingHypothesis;
      }
      return {
        ...state,
        assessment: action.assessment,
        finalHypothesis,
        phase: "reflection",
      };
    }

    case "set-reflection":
      requirePhase(state, "reflection");
      if (action.reflection.length > 2000) {
        throw new Error("Reflection must be 2000 characters or fewer.");
      }
      return { ...state, reflection: action.reflection };

    case "skip-reflection":
      requirePhase(state, "reflection");
      return { ...state, phase: "complete", reflectionSaved: false };

    case "reflection-saved":
      requirePhase(state, "reflection");
      return { ...state, phase: "complete", reflectionSaved: true };

    case "skip-review":
      requirePhase(
        state,
        "briefing",
        "hypothesis",
        "tool",
        "evidence",
        "assessment",
        "reflection"
      );
      return { ...state, phase: "skipped" };
  }
}
