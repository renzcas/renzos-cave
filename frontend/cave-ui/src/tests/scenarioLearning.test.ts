import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  caveReturnFixture,
  isRecordForScenarioFixture,
  scenarioEventFixture,
} from "../scenario/scenarioContracts.ts";
import { parseScenarioLearningRecord } from "../scenario/scenarioLearning.ts";

const validRecord = {
  schemaVersion: "1.0.0",
  eventId: scenarioEventFixture.event_id,
  questId: caveReturnFixture.cave_guidance.quest_candidate_id,
  selectedClaimId: "diversion-rumor",
  promptId: caveReturnFixture.cave_guidance.reflection_prompt.prompt_id,
  savedAt: "2026-12-03T00:30:00Z",
  reflection: "  The diversion remains unverified.  ",
};

describe("Scenario Learning Record", () => {
  it("normalizes the local reflection and links it to known evidence", () => {
    const record = parseScenarioLearningRecord(validRecord);

    assert.ok(record);
    assert.equal(record.reflection, "The diversion remains unverified.");
    assert.equal(isRecordForScenarioFixture(record), true);
  });

  it("rejects unknown fields so player text cannot leak into transport records", () => {
    const record = parseScenarioLearningRecord({
      ...validRecord,
      outboundPayload: validRecord.reflection,
    });

    assert.equal(record, null);
  });

  it("rejects empty or oversized reflections and non-evidence claim IDs", () => {
    assert.equal(
      parseScenarioLearningRecord({ ...validRecord, reflection: "  " }),
      null
    );
    assert.equal(
      parseScenarioLearningRecord({
        ...validRecord,
        reflection: "x".repeat(2001),
      }),
      null
    );
    assert.equal(
      isRecordForScenarioFixture(
        parseScenarioLearningRecord({
          ...validRecord,
          selectedClaimId: "stations-missed-reports",
        })
      ),
      false
    );
  });
});
