import { useState } from "react";
import { BasinEvidenceReview } from "./BasinEvidenceReview";
import {
  caveReturnFixture,
  scenarioEventFixture,
  type ScenarioLearningRecord,
} from "../scenario/scenarioContracts";
import type { ScenarioReflectionSaveMode } from "../scenario/scenarioLearning";

interface ScenarioRoomProps {
  unlocked: boolean;
  savedRecord: ScenarioLearningRecord | null;
  questCompleted: boolean;
  branchGrown: boolean;
  canGrowBranch: boolean;
  branchBlockReason: string | null;
  onSaveReflection: (
    selectedClaimId: string,
    reflection: string,
    mode: ScenarioReflectionSaveMode
  ) => boolean;
  onGrowBranch: () => boolean;
}

export function ScenarioRoom({
  unlocked,
  savedRecord,
  questCompleted,
  branchGrown,
  canGrowBranch,
  branchBlockReason,
  onSaveReflection,
  onGrowBranch,
}: ScenarioRoomProps) {
  const unverifiedClaim = scenarioEventFixture.claims.find(
    (claim) => claim.category === "unverified_claim"
  );
  const [selectedClaimId, setSelectedClaimId] = useState(
    savedRecord?.selectedClaimId ?? ""
  );
  const [reflection, setReflection] = useState(savedRecord?.reflection ?? "");
  const [answerChecked, setAnswerChecked] = useState(
    savedRecord?.selectedClaimId === unverifiedClaim?.claim_id
  );
  const [feedback, setFeedback] = useState("");

  function checkClaimSelection() {
    if (!selectedClaimId) {
      setFeedback("Choose a claim to assess first.");
      return;
    }

    if (selectedClaimId !== unverifiedClaim?.claim_id) {
      setAnswerChecked(false);
      setFeedback(
        "That statement is reported or analysis. Find the claim explicitly marked unverified."
      );
      return;
    }

    setAnswerChecked(true);
    setFeedback(
      "Correct. The upstream-diversion statement is an unverified claim, not an established fact."
    );
  }

  function saveReflection() {
    if (!answerChecked) {
      setFeedback("Assess the claim before recording your reflection.");
      return;
    }
    if (!reflection.trim()) {
      setFeedback("Write a short reflection before saving the learning record.");
      return;
    }

    const saved = onSaveReflection(
      selectedClaimId,
      reflection,
      "complete-quest"
    );
    setFeedback(
      saved
        ? "Learning record saved in this Cave checkpoint. Continue the Hall Pattern to unlock branch growth."
        : "The learning record could not be saved; progression has not advanced."
    );
  }

  function growReflectionBranch() {
    const grown = onGrowBranch();
    setFeedback(
      grown
        ? "Reflection Branch grown. The Cave recorded its scenario and Hall Pattern provenance."
        : "The Reflection Branch could not grow; its prerequisites remain unchanged."
    );
  }

  return (
    <section
      aria-label="Scenario Evidence Chamber"
      style={{
        marginTop: 16,
        padding: 14,
        border: "1px solid #7c3aed",
        borderRadius: 8,
        background: "#faf5ff",
      }}
    >
      <h2 style={{ marginTop: 0 }}>Evidence &amp; Scenario Room</h2>
      {!unlocked ? (
        <p>
          Locked: grow the Phase 1 TELE-TREE root before starting this
          post-Phase-1 extension.
        </p>
      ) : (
        <>
          <BasinEvidenceReview
            savedRecord={savedRecord}
            onSaveReflection={onSaveReflection}
          />

          <details className="scenario-room__existing-reflection">
            <summary>
              Existing Scenario Reflection v1 (checkpointed progression)
            </summary>
          <p>
            <strong>Fictional training fixture:</strong> this is not live news,
            and the simulation outcomes are illustrative. WW3 College,
            BIG_ANIMAL, and Renzo-Hacker-Lab are not connected at runtime.
          </p>

          <section aria-labelledby="scenario-event-title">
            <h3 id="scenario-event-title">Event: Basin Resilience</h3>
            <p>
              Fictional fixture reference time (not a verified reporting-gap
              time):{" "}
              <time dateTime={scenarioEventFixture.occurred_at}>
                {new Date(scenarioEventFixture.occurred_at).toLocaleString()}
              </time>
              . The source-note publication times below are also fictional
              fixture metadata and do not independently establish when the
              reporting gap began.
            </p>
            <ul aria-label="Fictional source notes">
              {scenarioEventFixture.provenance.sources.map((source) => (
                <li key={source.source_id}>
                  <strong>{source.title}</strong> — {source.publisher};{" "}
                  <time dateTime={source.published_at}>
                    {new Date(source.published_at).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
            <h4>Claims and observations</h4>
            <ul aria-label="Scenario claims">
              {scenarioEventFixture.claims.map((claim) => (
                <li key={claim.claim_id}>
                  <strong>
                    {claim.category.replaceAll("_", " ")} — {claim.confidence.toFixed(2)}
                  </strong>
                  : {claim.statement}
                </li>
              ))}
            </ul>
            <h4>Still uncertain</h4>
            <ul>
              {scenarioEventFixture.open_uncertainties.map((uncertainty) => (
                <li key={uncertainty}>{uncertainty}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="scenario-assessment-title">
            <h3 id="scenario-assessment-title">Evidence Check</h3>
            <fieldset>
              <legend>
                Which statement must remain an unverified claim?
              </legend>
              {scenarioEventFixture.claims.map((claim) => (
                <label
                  key={claim.claim_id}
                  style={{ display: "block", margin: "8px 0" }}
                >
                  <input
                    type="radio"
                    name="scenario-claim"
                    value={claim.claim_id}
                    checked={selectedClaimId === claim.claim_id}
                    onChange={() => {
                      setSelectedClaimId(claim.claim_id);
                      setAnswerChecked(false);
                      setFeedback("");
                    }}
                  />{" "}
                  {claim.statement}
                </label>
              ))}
            </fieldset>
            <button type="button" onClick={checkClaimSelection}>
              Check evidence
            </button>
          </section>

          <section aria-labelledby="scenario-outcomes-title">
            <h3 id="scenario-outcomes-title">Illustrative Scenario Outcomes</h3>
            {caveReturnFixture.outcomes.map((outcome) => (
              <article
                key={outcome.module_id}
                style={{
                  marginTop: 8,
                  padding: 10,
                  border: "1px solid #d8b4fe",
                  borderRadius: 6,
                }}
              >
                <h4 style={{ margin: "0 0 4px" }}>
                  {outcome.module_id.replaceAll("_", " ")}
                </h4>
                <p style={{ margin: "4px 0" }}>{outcome.summary}</p>
                <ul>
                  {outcome.indicator_changes.map((change) => (
                    <li key={change.indicator_id}>
                      {change.indicator_id.replaceAll("_", " ")}:{" "}
                      {change.before.toFixed(2)} → {change.after.toFixed(2)} —{" "}
                      {change.rationale}
                    </li>
                  ))}
                </ul>
                <p style={{ marginBottom: 0 }}>
                  Uncertainty: {outcome.uncertainty_notes.join(" ")}
                </p>
              </article>
            ))}
          </section>

          <section aria-labelledby="scenario-reflection-title">
            <h3 id="scenario-reflection-title">Return to the Cave</h3>
            <p>{caveReturnFixture.cave_guidance.reflection_prompt.text}</p>
            <label htmlFor="scenario-reflection">
              Your reflection (saved only in this browser; never sent to
              simulation modules)
            </label>
            <textarea
              id="scenario-reflection"
              maxLength={2000}
              rows={4}
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              style={{ display: "block", width: "100%", marginTop: 6 }}
            />
            <p>
              {reflection.trim().length}/2000 characters
              {savedRecord && (
                <>
                  {" "}
                  — saved{" "}
                  <time dateTime={savedRecord.savedAt}>
                    {new Date(savedRecord.savedAt).toLocaleString()}
                  </time>
                </>
              )}
            </p>
            <button
              type="button"
              disabled={!answerChecked || !reflection.trim()}
              onClick={saveReflection}
            >
              {questCompleted ? "Update Learning Record" : "Save Reflection"}
            </button>
            <p role="status" aria-live="polite">
              {feedback}
            </p>
            {questCompleted && (
              <p>
                Evidence Review complete. Your reflection is saved locally in
                the Cave checkpoint. It is not sent to any simulation module.
              </p>
            )}
          </section>

          <section aria-labelledby="reflection-branch-title">
            <h3 id="reflection-branch-title">TELE-TREE: Reflection Branch</h3>
            {branchGrown ? (
              <p>
                Reflection Branch recorded from this scenario and the Hall
                Pattern.
              </p>
            ) : canGrowBranch ? (
              <button type="button" onClick={growReflectionBranch}>
                Grow Reflection Branch
              </button>
            ) : (
              <p>
                {branchBlockReason ??
                  "Complete the reflection and Hall Pattern to grow this branch."}
              </p>
            )}
          </section>
          </details>
        </>
      )}
    </section>
  );
}
