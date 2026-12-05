import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createProcessTelemetrySession,
  processTelemetryActions,
} from "../scenario/processTelemetry.ts";
import {
  createBasinEvidenceReviewState,
  transitionBasinEvidenceReview,
  type BasinAssessment,
  type BasinHypothesisId,
} from "../scenario/basinEvidenceReview.ts";

function completeReview(
  startingHypothesis: BasinHypothesisId,
  assessment: BasinAssessment,
  optedIn = true
) {
  const session = createProcessTelemetrySession(optedIn);
  let state = createBasinEvidenceReviewState();

  state = transitionBasinEvidenceReview(state, { type: "begin" });
  session.record("experiment_started");
  state = transitionBasinEvidenceReview(state, {
    type: "choose-hypothesis",
    hypothesisId: startingHypothesis,
  });
  session.record("hypothesis_created");
  state = transitionBasinEvidenceReview(state, {
    type: "continue-to-tool",
  });
  state = transitionBasinEvidenceReview(state, {
    type: "select-comparison",
  });
  session.record("tool_selected");
  state = transitionBasinEvidenceReview(state, {
    type: "inspect-claim",
    claimId: "stations-missed-reports",
  });
  session.record("evidence_viewed");
  state = transitionBasinEvidenceReview(state, {
    type: "toggle-evidence",
    claimId: "stations-missed-reports",
    selected: true,
  });
  session.record("evidence_reference_added");
  state = transitionBasinEvidenceReview(state, {
    type: "continue-to-assessment",
  });
  session.record("comparison_completed");
  state = transitionBasinEvidenceReview(state, {
    type: "assess",
    assessment,
  });
  session.record("evidence_review_completed");
  state = transitionBasinEvidenceReview(state, {
    type: "skip-reflection",
  });
  session.record("reflection_skipped");
  session.record("experiment_completed");

  return {
    state,
    events: session.snapshot().map(({ schemaVersion, sequence, event }) => ({
      schemaVersion,
      sequence,
      event,
    })),
  };
}

describe("action-only process telemetry", () => {
  it("PT-01 process_telemetry_is_off_without_opt_in", () => {
    const session = createProcessTelemetrySession();

    session.record("experiment_started");
    session.record("experiment_completed");

    assert.deepEqual(session.snapshot(), []);
  });

  it("PT-02 process_telemetry_uses_allowlisted_fields", () => {
    const session = createProcessTelemetrySession(true);

    for (const action of processTelemetryActions) {
      session.record(action);
    }

    const events = session.snapshot();
    assert.equal(events.length, processTelemetryActions.length);
    assert.deepEqual(
      Object.keys(events[0] ?? {}).sort(),
      ["event", "runId", "schemaVersion", "sequence"]
    );
    assert.deepEqual(
      events.map(({ event }) => event),
      processTelemetryActions
    );
    assert.ok(events.every((event, index) => event.sequence === index + 1));
    assert.ok(events.every((event) => event.runId === events[0]?.runId));
  });

  it("PT-03 process_telemetry_does_not_score_conclusions", () => {
    const kept = completeReview("planned-maintenance", "keep");
    const qualified = completeReview("hardware-failure", "qualify");

    assert.equal(kept.state.phase, "complete");
    assert.equal(qualified.state.phase, "complete");
    assert.notEqual(kept.state.startingHypothesis, qualified.state.startingHypothesis);
    assert.notEqual(kept.state.assessment, qualified.state.assessment);
    assert.deepEqual(kept.events, qualified.events);
    assert.equal(JSON.stringify(kept.events).includes("planned-maintenance"), false);
    assert.equal(JSON.stringify(qualified.events).includes("hardware-failure"), false);
    assert.equal(JSON.stringify(kept.events).includes("score"), false);
  });

  it("PT-04 process_telemetry_is_local_and_run_scoped", () => {
    const originalFetch = globalThis.fetch;
    let remoteRequests = 0;
    globalThis.fetch = async () => {
      remoteRequests += 1;
      return new Response();
    };

    try {
      const firstRun = createProcessTelemetrySession(true);
      const secondRun = createProcessTelemetrySession(true);
      firstRun.record("experiment_started");
      secondRun.record("experiment_started");

      const firstEvent = firstRun.snapshot()[0];
      const secondEvent = secondRun.snapshot()[0];
      assert.ok(firstEvent);
      assert.ok(secondEvent);
      assert.notEqual(firstEvent.runId, secondEvent.runId);
      assert.equal(firstEvent.sequence, 1);
      assert.equal(secondEvent.sequence, 1);

      firstRun.close();
      assert.deepEqual(firstRun.snapshot(), []);
      firstRun.record("experiment_completed");
      assert.deepEqual(firstRun.snapshot(), []);
      assert.equal(remoteRequests, 0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("PT-05 process_telemetry_cannot_change_progression", () => {
    const progression = Object.freeze({
      xp: 120,
      quests: Object.freeze(["golden-bough", "shadow-wall"]),
      hallPatterns: Object.freeze(["observation"]),
      branches: Object.freeze(["first-root"]),
      checkpoint: Object.freeze({ version: 4, savedAt: "fixture" }),
    });
    const before = structuredClone(progression);

    const disabledReview = completeReview(
      "planned-maintenance",
      "keep",
      false
    );
    const enabledReview = completeReview(
      "planned-maintenance",
      "keep",
      true
    );

    assert.deepEqual(disabledReview.state, enabledReview.state);
    assert.deepEqual(disabledReview.events, []);
    assert.ok(enabledReview.events.length > 0);
    assert.deepEqual(progression, before);
  });
});
