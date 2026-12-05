import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createBasinEvidenceReviewState,
  transitionBasinEvidenceReview,
  type BasinAssessment,
  type BasinEvidenceReviewState,
  type BasinHypothesisId,
} from "../scenario/basinEvidenceReview.ts";
import { scenarioEventFixture } from "../scenario/scenarioContracts.ts";

function act(
  state: BasinEvidenceReviewState,
  action: Parameters<typeof transitionBasinEvidenceReview>[1]
) {
  return transitionBasinEvidenceReview(state, action);
}

function prepareAssessment(
  startingHypothesis: BasinHypothesisId,
  evidenceClaimId = "stations-missed-reports"
) {
  let state = createBasinEvidenceReviewState();
  state = act(state, { type: "begin" });
  state = act(state, {
    type: "choose-hypothesis",
    hypothesisId: startingHypothesis,
  });
  state = act(state, { type: "continue-to-tool" });
  state = act(state, { type: "select-comparison" });
  state = act(state, { type: "inspect-claim", claimId: evidenceClaimId });
  state = act(state, {
    type: "toggle-evidence",
    claimId: evidenceClaimId,
    selected: true,
  });
  return act(state, { type: "continue-to-assessment" });
}

function assess(
  state: BasinEvidenceReviewState,
  assessment: BasinAssessment,
  revisedHypothesis?: BasinHypothesisId
) {
  return act(state, {
    type: "assess",
    assessment,
    ...(revisedHypothesis ? { revisedHypothesis } : {}),
  });
}

describe("Basin Evidence Review state", () => {
  it("keeps fixture observations, rumor, and analysis in distinct categories", () => {
    const categoryFor = (claimId: string) =>
      scenarioEventFixture.claims.find((claim) => claim.claim_id === claimId)
        ?.category;

    assert.equal(
      categoryFor("maintenance-was-scheduled"),
      "reported_observation"
    );
    assert.equal(categoryFor("diversion-rumor"), "unverified_claim");
    assert.equal(categoryFor("water-status-not-established"), "analysis");
  });

  it("RS-01 allows a rumor hypothesis to be revised to insufficient evidence", () => {
    const state = prepareAssessment("upstream-diversion", "diversion-rumor");
    const result = assess(state, "withhold");

    assert.equal(result.phase, "reflection");
    assert.equal(result.startingHypothesis, "upstream-diversion");
    assert.equal(result.finalHypothesis, "insufficient-evidence");
    assert.equal(result.assessment, "withhold");
    assert.equal(result.reflectionSaved, false);
    assert.equal(act(result, { type: "skip-reflection" }).phase, "complete");
  });

  it("RS-02 allows a working theory to be kept without requiring revision", () => {
    const state = prepareAssessment(
      "planned-maintenance",
      "maintenance-was-scheduled"
    );
    const result = assess(state, "keep");

    assert.equal(result.phase, "reflection");
    assert.equal(result.finalHypothesis, "planned-maintenance");
    assert.equal(result.assessment, "keep");
    assert.equal(act(result, { type: "skip-reflection" }).phase, "complete");
  });

  it("RS-03 allows an insufficient-evidence hypothesis to complete", () => {
    const result = assess(prepareAssessment("insufficient-evidence"), "withhold");

    assert.equal(result.phase, "reflection");
    assert.equal(result.finalHypothesis, "insufficient-evidence");
    assert.equal(act(result, { type: "skip-reflection" }).phase, "complete");
  });

  it("RS-04 completes keep, revise, qualify, and withhold without an answer key", () => {
    const options: Array<{
      assessment: BasinAssessment;
      revisedHypothesis?: BasinHypothesisId;
      expectedHypothesis: BasinHypothesisId;
    }> = [
      {
        assessment: "keep",
        expectedHypothesis: "planned-maintenance",
      },
      {
        assessment: "revise",
        revisedHypothesis: "communications-loss",
        expectedHypothesis: "communications-loss",
      },
      {
        assessment: "qualify",
        expectedHypothesis: "planned-maintenance",
      },
      {
        assessment: "withhold",
        expectedHypothesis: "insufficient-evidence",
      },
    ];

    for (const option of options) {
      const result = assess(
        prepareAssessment("planned-maintenance"),
        option.assessment,
        option.revisedHypothesis
      );
      assert.equal(result.phase, "reflection");
      assert.equal(result.finalHypothesis, option.expectedHypothesis);
      assert.equal(result.assessment, option.assessment);
      assert.equal(result.reflectionSaved, false);
      assert.equal(act(result, { type: "skip-reflection" }).phase, "complete");
    }
  });

  it("requires inspected evidence before comparison and assessment", () => {
    let state = createBasinEvidenceReviewState();
    state = act(state, { type: "begin" });
    state = act(state, {
      type: "choose-hypothesis",
      hypothesisId: "planned-maintenance",
    });
    state = act(state, { type: "continue-to-tool" });
    state = act(state, { type: "select-comparison" });

    assert.throws(
      () =>
        act(state, {
          type: "toggle-evidence",
          claimId: "maintenance-was-scheduled",
          selected: true,
        }),
      /Inspect a claim/
    );
    assert.throws(
      () => act(state, { type: "continue-to-assessment" }),
      /at least one evidence reference/
    );
  });

  it("RS-05 rejects a premature assessment and allows leaving the review", () => {
    let state = createBasinEvidenceReviewState();
    state = act(state, { type: "begin" });
    state = act(state, {
      type: "choose-hypothesis",
      hypothesisId: "upstream-diversion",
    });
    assert.throws(
      () => assess(state, "withhold"),
      /not available during hypothesis/
    );
    state = act(state, { type: "skip-review" });

    assert.equal(state.phase, "skipped");
    assert.equal(state.reflectionSaved, false);
    assert.equal(state.assessment, null);
    assert.equal("score" in state, false);
    assert.equal(createBasinEvidenceReviewState().phase, "briefing");
  });

  it("only marks reflection saved after an explicit successful save action", () => {
    const state = assess(
      prepareAssessment("planned-maintenance"),
      "qualify"
    );
    const skipped = act(state, { type: "skip-reflection" });
    assert.equal(skipped.phase, "complete");
    assert.equal(skipped.reflectionSaved, false);

    const saved = act(state, { type: "reflection-saved" });
    assert.equal(saved.phase, "complete");
    assert.equal(saved.reflectionSaved, true);
  });
});
