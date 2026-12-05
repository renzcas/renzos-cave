import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  caveReturnFixture,
  scenarioEventFixture,
} from "../scenario/scenarioContracts.ts";
import { parseCaveReturnJson } from "../scenario/caveReturnValidation.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cloneFixture(): Record<string, unknown> {
  const parsed: unknown = JSON.parse(JSON.stringify(caveReturnFixture));
  if (!isRecord(parsed)) throw new Error("Fixture clone must be an object.");
  return parsed;
}

function firstOutcome(value: Record<string, unknown>): Record<string, unknown> {
  const outcomes = value.outcomes;
  assert.ok(Array.isArray(outcomes));
  assert.ok(isRecord(outcomes[0]));
  return outcomes[0];
}

function serialize(value: unknown): string {
  return JSON.stringify(value);
}

const availableQuestIds = new Set(["scenario-evidence-review"]);

describe("CaveReturn v1 validation", () => {
  it("CV-01 — accepts the serialized fictional fixture", () => {
    const eventBefore = structuredClone(scenarioEventFixture);
    const result = parseCaveReturnJson(
      serialize(caveReturnFixture),
      scenarioEventFixture,
      availableQuestIds
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.data.event_id, scenarioEventFixture.event_id);
    assert.deepEqual(
      result.data.outcomes.map((outcome) => outcome.status),
      ["illustrative", "illustrative", "illustrative"]
    );
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(scenarioEventFixture, eventBefore);
  });

  it("rejects malformed JSON without returning a partial value", () => {
    const result = parseCaveReturnJson(
      '{"schema_version":"1.0.0"',
      scenarioEventFixture
    );

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.deepEqual(result.errors[0], {
      code: "INVALID_JSON",
      path: "",
      message: "CaveReturn is not valid JSON.",
    });
    assert.equal("data" in result, false);
  });

  it("rejects non-object JSON roots", () => {
    for (const serialized of ["null", "[]", '"text"', "7"]) {
      const result = parseCaveReturnJson(serialized, scenarioEventFixture);
      assert.equal(result.ok, false);
      if (result.ok) continue;
      assert.equal(result.errors[0]?.code, "ROOT_NOT_OBJECT");
    }
  });

  it("rejects an unsupported contract version", () => {
    const input = cloneFixture();
    input.schema_version = "2.0.0";
    const result = parseCaveReturnJson(serialize(input), scenarioEventFixture);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors[0]?.code, "UNSUPPORTED_VERSION");
    assert.equal(result.errors[0]?.path, "/schema_version");
  });

  it("CV-02 — rejects a missing required root field", () => {
    const input = cloneFixture();
    delete input.result_id;
    const result = parseCaveReturnJson(serialize(input), scenarioEventFixture);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors[0]?.code, "SCHEMA_INVALID");
    assert.equal(result.errors[0]?.path, "/result_id");
    assert.equal("data" in result, false);
  });

  it("CV-03 — rejects a well-formed return for a different event", () => {
    const input = cloneFixture();
    input.event_id = "evt-another-event-01";
    const result = parseCaveReturnJson(
      serialize(input),
      scenarioEventFixture,
      availableQuestIds
    );

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors[0]?.code, "EVENT_MISMATCH");
    assert.equal(result.errors[0]?.path, "/event_id");
  });

  it("CV-04 — rejects an outcome missing required evidence references", () => {
    const input = cloneFixture();
    delete firstOutcome(input).evidence_source_ids;
    const result = parseCaveReturnJson(serialize(input), scenarioEventFixture);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors[0]?.code, "SCHEMA_INVALID");
    assert.equal(
      result.errors[0]?.path,
      "/outcomes/0/evidence_source_ids"
    );
  });

  it("CV-05 — rejects payload fields that attempt gameplay mutation", () => {
    const input = cloneFixture();
    input.xp_award = 9999;
    input.quest_complete = true;
    const result = parseCaveReturnJson(serialize(input), scenarioEventFixture);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.errors[0]?.code, "SCHEMA_INVALID");
    assert.equal(result.errors[0]?.path, "/xp_award");
    assert.equal("data" in result, false);
  });

  it("CV-06 — keeps an unknown quest candidate advisory only", () => {
    const input = cloneFixture();
    const guidance = input.cave_guidance;
    assert.ok(isRecord(guidance));
    guidance.quest_candidate_id = "future-quest-proposal";
    const result = parseCaveReturnJson(
      serialize(input),
      scenarioEventFixture,
      availableQuestIds
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(
      result.data.cave_guidance.quest_candidate_id,
      "future-quest-proposal"
    );
    assert.deepEqual(result.warnings, [
      {
        code: "QUEST_CANDIDATE_UNMAPPED",
        path: "/cave_guidance/quest_candidate_id",
        message:
          "Suggested quest is not available in this Cave; the result remains informational.",
      },
    ]);
    assert.equal("xp_award" in result, false);
    assert.equal("quest_complete" in result, false);
  });

  it("rejects unknown evidence sources and prompt claims", () => {
    const input = cloneFixture();
    const sourceIds = firstOutcome(input).evidence_source_ids;
    assert.ok(Array.isArray(sourceIds));
    sourceIds[0] = "unknown-source";
    const guidance = input.cave_guidance;
    assert.ok(isRecord(guidance));
    const prompt = guidance.reflection_prompt;
    assert.ok(isRecord(prompt));
    const claimIds = prompt.related_claim_ids;
    assert.ok(Array.isArray(claimIds));
    claimIds[0] = "unknown-claim";

    const result = parseCaveReturnJson(serialize(input), scenarioEventFixture);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.deepEqual(
      result.errors.map(({ code, path }) => ({ code, path })),
      [
        {
          code: "UNKNOWN_EVIDENCE_SOURCE",
          path: "/outcomes/0/evidence_source_ids/0",
        },
        {
          code: "UNKNOWN_CLAIM",
          path: "/cave_guidance/reflection_prompt/related_claim_ids/0",
        },
      ]
    );
  });

  it("rejects duplicate references, invalid timestamps, and out-of-range values", () => {
    const input = cloneFixture();
    const outcome = firstOutcome(input);
    const sourceIds = outcome.evidence_source_ids;
    assert.ok(Array.isArray(sourceIds));
    sourceIds[1] = sourceIds[0];
    input.returned_at = "2026-02-31T18:00:00Z";
    const changes = outcome.indicator_changes;
    assert.ok(Array.isArray(changes));
    assert.ok(isRecord(changes[0]));
    changes[0].after = 1.5;

    const result = parseCaveReturnJson(serialize(input), scenarioEventFixture);

    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.deepEqual(
      result.errors.map(({ path }) => path),
      [
        "/returned_at",
        "/outcomes/0/indicator_changes/0/after",
        "/outcomes/0/evidence_source_ids/1",
      ]
    );
  });
});
