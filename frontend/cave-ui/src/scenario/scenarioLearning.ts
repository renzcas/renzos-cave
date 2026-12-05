import type { ScenarioLearningRecord } from "./scenarioContracts";

const MAX_REFLECTION_LENGTH = 2000;

export type ScenarioReflectionSaveMode = "record-only" | "complete-quest";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseScenarioLearningRecord(
  value: unknown
): ScenarioLearningRecord | null {
  if (!isRecord(value)) return null;
  const expectedKeys = [
    "schemaVersion",
    "eventId",
    "questId",
    "selectedClaimId",
    "promptId",
    "savedAt",
    "reflection",
  ];
  if (
    Object.keys(value).length !== expectedKeys.length ||
    expectedKeys.some((key) => !(key in value)) ||
    value.schemaVersion !== "1.0.0" ||
    typeof value.eventId !== "string" ||
    !/^evt-[a-z0-9][a-z0-9-]{2,63}$/.test(value.eventId) ||
    typeof value.questId !== "string" ||
    !/^[a-z0-9][a-z0-9-]{2,63}$/.test(value.questId) ||
    typeof value.selectedClaimId !== "string" ||
    !/^[a-z0-9][a-z0-9-]{1,63}$/.test(value.selectedClaimId) ||
    typeof value.promptId !== "string" ||
    !/^[a-z0-9][a-z0-9-]{2,63}$/.test(value.promptId) ||
    typeof value.savedAt !== "string" ||
    !Number.isFinite(Date.parse(value.savedAt)) ||
    typeof value.reflection !== "string" ||
    value.reflection.trim().length === 0 ||
    value.reflection.trim().length > MAX_REFLECTION_LENGTH
  ) {
    return null;
  }

  return {
    schemaVersion: "1.0.0",
    eventId: value.eventId,
    questId: value.questId,
    selectedClaimId: value.selectedClaimId,
    promptId: value.promptId,
    savedAt: value.savedAt,
    reflection: value.reflection.trim(),
  };
}
