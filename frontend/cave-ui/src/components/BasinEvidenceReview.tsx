import { useState } from "react";
import {
  basinHypotheses,
  createBasinEvidenceReviewState,
  transitionBasinEvidenceReview,
  type BasinAssessment,
  type BasinEvidenceReviewAction,
  type BasinHypothesisId,
  type BasinReviewPhase,
} from "../scenario/basinEvidenceReview";
import {
  caveReturnFixture,
  scenarioEventFixture,
  type ScenarioLearningRecord,
} from "../scenario/scenarioContracts";
import "./BasinEvidenceReview.css";

interface BasinEvidenceReviewProps {
  savedRecord: ScenarioLearningRecord | null;
  onSaveReflection: (
    selectedClaimId: string,
    reflection: string,
    mode: "record-only"
  ) => boolean;
}

const unverifiedClaimId = "diversion-rumor";

const investigationSteps: Array<{
  phase: BasinReviewPhase;
  label: string;
}> = [
  { phase: "briefing", label: "Briefing" },
  { phase: "hypothesis", label: "Working idea" },
  { phase: "tool", label: "Comparison rune" },
  { phase: "evidence", label: "Evidence" },
  { phase: "assessment", label: "Revisit your view" },
  { phase: "reflection", label: "Optional reflection" },
];

const assessmentOptions: Array<{
  value: BasinAssessment;
  label: string;
  description: string;
}> = [
  {
    value: "keep",
    label: "Keep",
    description: "Keep the working hypothesis as a possibility.",
  },
  {
    value: "revise",
    label: "Revise",
    description: "Choose a different possibility to examine.",
  },
  {
    value: "qualify",
    label: "Qualify",
    description: "Keep the idea, while making its limits explicit.",
  },
  {
    value: "withhold",
    label: "Withhold judgment",
    description: "The available fixture does not establish a cause.",
  },
];

function getHypothesisLabel(hypothesisId: BasinHypothesisId | null): string {
  return (
    basinHypotheses.find((hypothesis) => hypothesis.id === hypothesisId)
      ?.label ?? "No hypothesis selected"
  );
}

function getCategoryLabel(category: string): string {
  return category.replaceAll("_", " ");
}

export function BasinEvidenceReview({
  savedRecord,
  onSaveReflection,
}: BasinEvidenceReviewProps) {
  const [review, setReview] = useState(createBasinEvidenceReviewState);
  const [selectedAssessment, setSelectedAssessment] =
    useState<BasinAssessment | null>(null);
  const [revisedHypothesis, setRevisedHypothesis] =
    useState<BasinHypothesisId | "">("");
  const [actionError, setActionError] = useState("");
  const [saveError, setSaveError] = useState("");

  function dispatch(action: BasinEvidenceReviewAction) {
    try {
      setReview(transitionBasinEvidenceReview(review, action));
      setActionError("");
      setSaveError("");
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "That review step could not be completed."
      );
    }
  }

  function saveReflection() {
    if (!review.reflection.trim()) {
      setSaveError("Write a reflection before saving.");
      return;
    }
    if (!review.inspectedClaimIds.includes(unverifiedClaimId)) {
      setSaveError(
        "Inspect the unverified diversion claim before saving; the current Cave learning record links reflections to that claim."
      );
      return;
    }

    const saved = onSaveReflection(
      unverifiedClaimId,
      review.reflection,
      "record-only"
    );
    if (!saved) {
      setSaveError(
        "The reflection could not be saved. No review or progression state was advanced."
      );
      return;
    }
    dispatch({ type: "reflection-saved" });
  }

  const selectedEvidence = review.selectedEvidenceClaimIds
    .map((claimId) =>
      scenarioEventFixture.claims.find((claim) => claim.claim_id === claimId)
    )
    .filter((claim) => claim !== undefined);
  const currentStep =
    review.phase === "complete"
      ? investigationSteps.length
      : investigationSteps.findIndex((step) => step.phase === review.phase);

  return (
    <section
      className="basin-review"
      aria-label="Basin Evidence Review"
      data-testid="basin-evidence-review"
    >
      <header className="basin-review__header">
        <p className="basin-review__eyebrow">Guided investigation · local fixture</p>
        <h3>The Missing Reports: Basin Evidence Review</h3>
        <p>
          Two fictional basin stations missed their reporting windows. One
          source note claims a maintenance notice was published before the
          reporting gap, but the fixture lacks the source payload and a
          verifiable gap timestamp, so that sequence cannot be independently
          checked. A rumor suggests an upstream diversion; the fixture does not
          establish a cause or a change in water availability.
        </p>
        <p className="basin-review__note">
          Confidence values are fixture annotations, not calibrated
          probabilities. This review has no answer score and does not change
          Cave progression.
        </p>
      </header>

      {review.phase !== "skipped" && (
        <ol className="basin-review__trail" aria-label="Investigation trail">
          {investigationSteps.map((step, index) => {
            const state =
              index < currentStep
                ? "Visited"
                : index === currentStep
                  ? "Current"
                  : "Next";
            return (
              <li
                key={step.phase}
                className={`basin-review__trail-step basin-review__trail-step--${state.toLowerCase()}`}
                aria-current={state === "Current" ? "step" : undefined}
              >
                <span>{step.label}</span>
                <small>{state}</small>
              </li>
            );
          })}
        </ol>
      )}

      {review.phase === "briefing" && (
        <details className="basin-review__briefing-sources">
          <summary>Open fictional source notes and evidence preview</summary>
          <ul>
            {scenarioEventFixture.claims.map((claim) => (
              <li key={claim.claim_id}>
                <strong>{getCategoryLabel(claim.category)}</strong>:{" "}
                {claim.statement} — fixture confidence annotation{" "}
                {claim.confidence.toFixed(2)}
              </li>
            ))}
          </ul>
          <ul>
            {scenarioEventFixture.provenance.sources.map((source) => (
              <li key={source.source_id}>
                {source.title} — {source.publisher}
              </li>
            ))}
          </ul>
          <p>Still uncertain:</p>
          <ul>
            {scenarioEventFixture.open_uncertainties.map((uncertainty) => (
              <li key={uncertainty}>{uncertainty}</li>
            ))}
          </ul>
        </details>
      )}

      {review.phase === "briefing" && (
        <div className="basin-review__actions">
          <button type="button" onClick={() => dispatch({ type: "begin" })}>
            Begin investigation
          </button>
          <button
            type="button"
            className="basin-review__secondary"
            onClick={() => dispatch({ type: "skip-review" })}
          >
            Not now
          </button>
        </div>
      )}

      {review.phase === "hypothesis" && (
        <section aria-labelledby="basin-hypothesis-title">
          <h4 id="basin-hypothesis-title">Choose a working hypothesis</h4>
          <p>
            This is a provisional idea to examine, not a verdict. You can keep,
            change, qualify, or withhold it later.
          </p>
          <fieldset className="basin-review__choices">
            <legend>What should we examine first?</legend>
            {basinHypotheses.map((hypothesis) => (
              <label key={hypothesis.id}>
                <input
                  type="radio"
                  name="basin-working-hypothesis"
                  value={hypothesis.id}
                  checked={review.startingHypothesis === hypothesis.id}
                  onChange={() =>
                    dispatch({
                      type: "choose-hypothesis",
                      hypothesisId: hypothesis.id,
                    })
                  }
                />
                <span>{hypothesis.label}</span>
              </label>
            ))}
          </fieldset>
          <div className="basin-review__actions">
            <button
              type="button"
              disabled={!review.startingHypothesis}
              onClick={() => dispatch({ type: "continue-to-tool" })}
            >
              Continue to the comparison rune
            </button>
            <button
              type="button"
              className="basin-review__secondary"
              onClick={() => dispatch({ type: "skip-review" })}
            >
              Leave review
            </button>
          </div>
        </section>
      )}

      {review.phase === "tool" && (
        <section aria-labelledby="basin-tool-title">
          <h4 id="basin-tool-title">The Rune of Comparison</h4>
          <p>
            Starting idea: <strong>{getHypothesisLabel(review.startingHypothesis)}</strong>
          </p>
          <p>
            This rune places the local records side by side. It cannot reveal a
            cause the records do not contain, and it does not call a live
            simulator.
          </p>
          <div className="basin-review__actions">
            <button
              type="button"
              onClick={() => dispatch({ type: "select-comparison" })}
            >
              Compare local records
            </button>
            <button
              type="button"
              className="basin-review__secondary"
              onClick={() => dispatch({ type: "skip-review" })}
            >
              Leave review
            </button>
          </div>
        </section>
      )}

      {review.phase === "evidence" && (
        <section aria-labelledby="basin-evidence-title">
          <h4 id="basin-evidence-title">Lay the records side by side</h4>
          <p>
            Starting hypothesis:{" "}
            <strong>{getHypothesisLabel(review.startingHypothesis)}</strong>
          </p>

          <div className="basin-review__outcomes">
            <h5>Illustrative fixture outcomes — not live simulation results</h5>
            {caveReturnFixture.outcomes.map((outcome) => (
              <article key={outcome.module_id}>
                <h6>{getCategoryLabel(outcome.module_id)}</h6>
                <p>{outcome.summary}</p>
                <p className="basin-review__note">
                  {outcome.uncertainty_notes.join(" ")}
                </p>
              </article>
            ))}
          </div>

          <h5>Fictional source claims and analysis</h5>
          <p>
            Inspect a claim and its source before adding it as an evidence
            reference. A claim's category is not the same as your hypothesis.
          </p>
          <div className="basin-review__claims">
            {scenarioEventFixture.claims.map((claim) => {
              const inspected = review.inspectedClaimIds.includes(
                claim.claim_id
              );
              const selected = review.selectedEvidenceClaimIds.includes(
                claim.claim_id
              );
              const sources = scenarioEventFixture.provenance.sources.filter(
                (source) => claim.source_ids.includes(source.source_id)
              );
              return (
                <article
                  className="basin-review__claim"
                  key={claim.claim_id}
                  data-testid={`basin-claim-${claim.claim_id}`}
                >
                  <p className="basin-review__category">
                    {getCategoryLabel(claim.category)}
                  </p>
                  <p>{claim.statement}</p>
                  <p className="basin-review__note">
                    Fixture confidence annotation: {claim.confidence.toFixed(2)}
                  </p>
                  {!inspected ? (
                    <button
                      type="button"
                      className="basin-review__secondary"
                      onClick={() =>
                        dispatch({
                          type: "inspect-claim",
                          claimId: claim.claim_id,
                        })
                      }
                    >
                      Inspect source notes
                    </button>
                  ) : (
                    <div className="basin-review__source-notes">
                      <h6>Source notes</h6>
                      {sources.map((source) => (
                        <p key={source.source_id}>
                          <strong>{source.title}</strong> — {source.publisher}
                        </p>
                      ))}
                      <label>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(event) =>
                            dispatch({
                              type: "toggle-evidence",
                              claimId: claim.claim_id,
                              selected: event.target.checked,
                            })
                          }
                        />
                        Add this claim as an evidence reference
                      </label>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <section aria-labelledby="basin-uncertainty-title">
            <h5 id="basin-uncertainty-title">Still uncertain</h5>
            <ul>
              {scenarioEventFixture.open_uncertainties.map((uncertainty) => (
                <li key={uncertainty}>{uncertainty}</li>
              ))}
            </ul>
          </section>

          <section
            className="basin-review__notebook"
            aria-labelledby="basin-notebook-title"
          >
            <h5 id="basin-notebook-title">Investigation notebook</h5>
            <p aria-live="polite">
              Selected evidence references: {selectedEvidence.length}
            </p>
            {selectedEvidence.length === 0 ? (
              <p>
                Inspect a source above, then add a claim to keep it in your
                notebook for assessment.
              </p>
            ) : (
              <ul>
                {selectedEvidence.map((claim) => (
                  <li key={claim.claim_id}>
                    <strong>{getCategoryLabel(claim.category)}:</strong>{" "}
                    {claim.statement}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="basin-review__actions">
            <button
              type="button"
              disabled={selectedEvidence.length === 0}
              onClick={() =>
                dispatch({ type: "continue-to-assessment" })
              }
            >
              Continue to assessment
            </button>
            <button
              type="button"
              className="basin-review__secondary"
              onClick={() => dispatch({ type: "skip-review" })}
            >
              Leave review
            </button>
          </div>
        </section>
      )}

      {review.phase === "assessment" && (
        <section aria-labelledby="basin-assessment-title">
          <h4 id="basin-assessment-title">What changed after comparison?</h4>
          <p>
            Your starting hypothesis was{" "}
            <strong>{getHypothesisLabel(review.startingHypothesis)}</strong>.
            The evidence you selected is shown below; choose the assessment
            that best describes your current view.
          </p>
          <ul className="basin-review__selected-evidence">
            {selectedEvidence.map((claim) => (
              <li key={claim.claim_id}>
                <strong>{getCategoryLabel(claim.category)}:</strong>{" "}
                {claim.statement}
              </li>
            ))}
          </ul>
          <fieldset className="basin-review__choices">
            <legend>Choose an assessment; none is scored</legend>
            {assessmentOptions.map((option) => (
              <label key={option.value}>
                <input
                  type="radio"
                  name="basin-assessment"
                  value={option.value}
                  checked={selectedAssessment === option.value}
                  onChange={() => setSelectedAssessment(option.value)}
                />
                <span>
                  <strong>{option.label}</strong> — {option.description}
                </span>
              </label>
            ))}
          </fieldset>
          {selectedAssessment === "revise" && (
            <label className="basin-review__revision">
              Revised working hypothesis
              <select
                value={revisedHypothesis}
                onChange={(event) => {
                  const selected = basinHypotheses.find(
                    (hypothesis) => hypothesis.id === event.target.value
                  );
                  setRevisedHypothesis(selected?.id ?? "");
                }}
              >
                <option value="">Choose a different possibility</option>
                {basinHypotheses
                  .filter(
                    (hypothesis) =>
                      hypothesis.id !== review.startingHypothesis
                  )
                  .map((hypothesis) => (
                    <option key={hypothesis.id} value={hypothesis.id}>
                      {hypothesis.label}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <div className="basin-review__actions">
            <button
              type="button"
              disabled={
                selectedAssessment === null ||
                (selectedAssessment === "revise" && !revisedHypothesis)
              }
              onClick={() => {
                if (!selectedAssessment) return;
                dispatch({
                  type: "assess",
                  assessment: selectedAssessment,
                  ...(revisedHypothesis
                    ? { revisedHypothesis }
                    : {}),
                });
              }}
            >
              Continue to reflection or skip
            </button>
            <button
              type="button"
              className="basin-review__secondary"
              onClick={() => dispatch({ type: "skip-review" })}
            >
              Leave review
            </button>
          </div>
        </section>
      )}

      {review.phase === "reflection" && (
        <section aria-labelledby="basin-reflection-title">
          <h4 id="basin-reflection-title">Reflect—or continue</h4>
          <p>
            Assessment: <strong>{review.assessment}</strong>. Current view:{" "}
            <strong>{getHypothesisLabel(review.finalHypothesis)}</strong>.
          </p>
          <p>
            What evidence shaped your view? What remains uncertain? Reflection
            is optional, is never scored, and is not used to infer or diagnose
            anything about you.
          </p>
          <label htmlFor="basin-review-reflection">
            Your reflection (saved only in this browser)
          </label>
          <textarea
            id="basin-review-reflection"
            maxLength={2000}
            rows={4}
            value={review.reflection}
            onChange={(event) =>
              dispatch({
                type: "set-reflection",
                reflection: event.target.value,
              })
            }
          />
          {review.reflection.trim().length > 0 &&
            !review.inspectedClaimIds.includes(unverifiedClaimId) && (
              <p className="basin-review__note">
                To save through the existing Cave record, inspect the
                unverified diversion claim so the saved reflection has an
                evidence reference. You can also skip saving.
              </p>
            )}
          <div className="basin-review__actions">
            <button
              type="button"
              disabled={
                !review.reflection.trim() ||
                !review.inspectedClaimIds.includes(unverifiedClaimId)
              }
              onClick={saveReflection}
            >
              Save reflection only
            </button>
            <button
              type="button"
              className="basin-review__secondary"
              onClick={() => dispatch({ type: "skip-reflection" })}
            >
              Skip reflection
            </button>
          </div>
          {saveError && (
            <p className="basin-review__error" role="alert">
              {saveError}
            </p>
          )}
        </section>
      )}

      {review.phase === "complete" && (
        <section aria-labelledby="basin-complete-title">
          <h4 id="basin-complete-title">Review complete</h4>
          <p>
            You have not proved a cause. The records show what is supported and
            where their limits remain.
          </p>
          <p>
            Your assessment: <strong>{review.assessment}</strong> —{" "}
            {getHypothesisLabel(review.finalHypothesis)}.
          </p>
          {review.reflectionSaved && (
            <p role="status">
              Reflection saved to the local Cave checkpoint. No quest, XP,
              Hall fragment, or TELE-TREE state was changed by this review.
            </p>
          )}
          {!review.reflectionSaved && (
            <p role="status">
              No reflection was saved. No quest, XP, Hall fragment, or
              TELE-TREE state was changed by this review.
            </p>
          )}
          {savedRecord && (
            <p className="basin-review__note">
              A Cave learning record is available in this browser.
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setReview(createBasinEvidenceReviewState());
              setSelectedAssessment(null);
              setRevisedHypothesis("");
              setActionError("");
              setSaveError("");
            }}
          >
            Start another review
          </button>
        </section>
      )}

      {review.phase === "skipped" && (
        <section aria-labelledby="basin-skipped-title">
          <h4 id="basin-skipped-title">Review left for later</h4>
          <p>
            This investigation was not marked complete. No reflection or
            progression state was saved.
          </p>
          <button
            type="button"
            onClick={() => {
              setReview(createBasinEvidenceReviewState());
              setSelectedAssessment(null);
              setRevisedHypothesis("");
              setActionError("");
              setSaveError("");
            }}
          >
            Start review
          </button>
        </section>
      )}

      {actionError && (
        <p className="basin-review__error" role="alert">
          {actionError}
        </p>
      )}
    </section>
  );
}
