import type { CaveReturnV1, ScenarioEventV1 } from "./scenarioContracts.ts";

export type CaveReturnErrorCode =
  | "INVALID_JSON"
  | "ROOT_NOT_OBJECT"
  | "UNSUPPORTED_VERSION"
  | "SCHEMA_INVALID"
  | "EVENT_MISMATCH"
  | "UNKNOWN_EVIDENCE_SOURCE"
  | "UNKNOWN_CLAIM";

export interface CaveReturnValidationIssue {
  code: CaveReturnErrorCode;
  path: string;
  message: string;
}

export interface CaveReturnValidationWarning {
  code: "QUEST_CANDIDATE_UNMAPPED";
  path: "/cave_guidance/quest_candidate_id";
  message: string;
}

export type CaveReturnParseResult =
  | {
      ok: true;
      data: CaveReturnV1;
      warnings: CaveReturnValidationWarning[];
    }
  | {
      ok: false;
      errors: CaveReturnValidationIssue[];
    };

type JsonRecord = Record<string, unknown>;

const ID_PATTERNS = {
  result: /^ret-[a-z0-9][a-z0-9-]{2,63}$/,
  event: /^evt-[a-z0-9][a-z0-9-]{2,63}$/,
  candidate: /^[a-z0-9][a-z0-9-]{2,63}$/,
  prompt: /^[a-z0-9][a-z0-9-]{2,63}$/,
  claim: /^[a-z0-9][a-z0-9-]{1,63}$/,
  indicator: /^[a-z0-9][a-z0-9_-]{0,63}$/,
  source: /^[a-z0-9][a-z0-9-]{1,63}$/,
} as const;

const MODULE_IDS = new Set(["ww3_college", "big_animal", "hacker_lab"]);
const OUTCOME_STATUSES = new Set([
  "illustrative",
  "completed",
  "unavailable",
  "not_run",
]);

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(record: JsonRecord, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function pointer(parent: string, token: string | number): string {
  const escaped = String(token).replace(/~/g, "~0").replace(/\//g, "~1");
  return `${parent}/${escaped}`;
}

function issue(
  errors: CaveReturnValidationIssue[],
  path: string,
  detail: string
): void {
  errors.push({
    code: "SCHEMA_INVALID",
    path,
    message: `CaveReturn does not match the v1 contract at ${path || "/"}. ${detail}`,
  });
}

function checkObjectShape(
  value: JsonRecord,
  path: string,
  required: readonly string[],
  allowed: readonly string[],
  errors: CaveReturnValidationIssue[]
): void {
  for (const key of required) {
    if (!hasOwn(value, key)) {
      issue(errors, pointer(path, key), "Required property is missing.");
    }
  }

  const allowedKeys = new Set(allowed);
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) {
      issue(errors, pointer(path, key), "Additional properties are not allowed.");
    }
  }
}

function checkString(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[],
  options: {
    pattern?: RegExp;
    minLength?: number;
    maxLength?: number;
  } = {}
): value is string {
  if (typeof value !== "string") {
    issue(errors, path, "Expected a string.");
    return false;
  }

  const length = Array.from(value).length;
  if (options.minLength !== undefined && length < options.minLength) {
    issue(errors, path, `String must contain at least ${options.minLength} character.`);
  }
  if (options.maxLength !== undefined && length > options.maxLength) {
    issue(errors, path, `String must contain at most ${options.maxLength} characters.`);
  }
  if (options.pattern && !options.pattern.test(value)) {
    issue(errors, path, "String does not match the required format.");
  }
  return true;
}

function checkDateTime(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[]
): value is string {
  if (typeof value !== "string") {
    issue(errors, path, "Expected a date-time string.");
    return false;
  }

  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|([+-])(\d{2}):(\d{2}))$/.exec(
      value
    );
  if (!match) {
    issue(errors, path, "Expected an RFC 3339 date-time.");
    return true;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[8] === undefined ? 0 : Number(match[8]);
  const offsetMinute = match[9] === undefined ? 0 : Number(match[9]);
  const leapYear =
    year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > (daysInMonth[month - 1] ?? 0) ||
    hour > 23 ||
    minute > 59 ||
    second > 60 ||
    offsetHour > 23 ||
    offsetMinute > 59
  ) {
    issue(errors, path, "Expected a valid RFC 3339 date-time.");
  }
  return true;
}

function checkNumber(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[]
): value is number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  ) {
    issue(errors, path, "Expected a number from 0 through 1.");
    return false;
  }
  return true;
}

function checkStringArray(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[],
  options: {
    itemPattern?: RegExp;
    minItems?: number;
    maxItemLength?: number;
    unique?: boolean;
  } = {}
): value is string[] {
  if (!Array.isArray(value)) {
    issue(errors, path, "Expected an array.");
    return false;
  }

  if (options.minItems !== undefined && value.length < options.minItems) {
    issue(errors, path, `Array must contain at least ${options.minItems} item.`);
  }

  const seen = new Set<string>();
  value.forEach((item, index) => {
    const itemPath = pointer(path, index);
    if (
      checkString(item, itemPath, errors, {
        pattern: options.itemPattern,
        minLength: options.maxItemLength === undefined ? undefined : 1,
        maxLength: options.maxItemLength,
      })
    ) {
      if (options.unique && seen.has(item)) {
        issue(errors, itemPath, "Array items must be unique.");
      }
      seen.add(item);
    }
  });
  return true;
}

function checkTextArray(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[]
): value is string[] {
  if (!Array.isArray(value)) {
    issue(errors, path, "Expected an array.");
    return false;
  }
  value.forEach((item, index) => {
    checkString(item, pointer(path, index), errors, {
      minLength: 1,
      maxLength: 500,
    });
  });
  return true;
}

function checkIndicatorChanges(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[]
): boolean {
  if (!Array.isArray(value)) {
    issue(errors, path, "Expected an array.");
    return false;
  }

  value.forEach((change, index) => {
    const changePath = pointer(path, index);
    if (!isRecord(change)) {
      issue(errors, changePath, "Expected an object.");
      return;
    }
    checkObjectShape(
      change,
      changePath,
      ["indicator_id", "before", "after", "rationale"],
      ["indicator_id", "before", "after", "rationale"],
      errors
    );
    if (hasOwn(change, "indicator_id")) {
      checkString(change.indicator_id, pointer(changePath, "indicator_id"), errors, {
        pattern: ID_PATTERNS.indicator,
      });
    }
    if (hasOwn(change, "before")) {
      checkNumber(change.before, pointer(changePath, "before"), errors);
    }
    if (hasOwn(change, "after")) {
      checkNumber(change.after, pointer(changePath, "after"), errors);
    }
    if (hasOwn(change, "rationale")) {
      checkString(change.rationale, pointer(changePath, "rationale"), errors, {
        minLength: 1,
        maxLength: 500,
      });
    }
  });
  return true;
}

function checkOutcome(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[]
): boolean {
  if (!isRecord(value)) {
    issue(errors, path, "Expected an object.");
    return false;
  }

  const keys = [
    "module_id",
    "status",
    "summary",
    "indicator_changes",
    "evidence_source_ids",
    "uncertainty_notes",
  ];
  checkObjectShape(value, path, keys, keys, errors);

  if (hasOwn(value, "module_id")) {
    if (
      typeof value.module_id !== "string" ||
      !MODULE_IDS.has(value.module_id)
    ) {
      issue(errors, pointer(path, "module_id"), "Unknown module ID.");
    }
  }
  if (hasOwn(value, "status")) {
    if (
      typeof value.status !== "string" ||
      !OUTCOME_STATUSES.has(value.status)
    ) {
      issue(errors, pointer(path, "status"), "Unknown outcome status.");
    }
  }
  if (hasOwn(value, "summary")) {
    checkString(value.summary, pointer(path, "summary"), errors, {
      minLength: 1,
      maxLength: 1500,
    });
  }
  if (hasOwn(value, "indicator_changes")) {
    checkIndicatorChanges(
      value.indicator_changes,
      pointer(path, "indicator_changes"),
      errors
    );
  }
  if (hasOwn(value, "evidence_source_ids")) {
    checkStringArray(
      value.evidence_source_ids,
      pointer(path, "evidence_source_ids"),
      errors,
      { itemPattern: ID_PATTERNS.source, unique: true }
    );
  }
  if (hasOwn(value, "uncertainty_notes")) {
    checkTextArray(
      value.uncertainty_notes,
      pointer(path, "uncertainty_notes"),
      errors
    );
  }
  return true;
}

function checkGuidance(
  value: unknown,
  path: string,
  errors: CaveReturnValidationIssue[]
): boolean {
  if (!isRecord(value)) {
    issue(errors, path, "Expected an object.");
    return false;
  }

  const keys = ["quest_candidate_id", "reflection_prompt"];
  checkObjectShape(value, path, keys, keys, errors);
  if (hasOwn(value, "quest_candidate_id")) {
    checkString(
      value.quest_candidate_id,
      pointer(path, "quest_candidate_id"),
      errors,
      { pattern: ID_PATTERNS.candidate }
    );
  }

  if (!hasOwn(value, "reflection_prompt")) return true;
  const prompt = value.reflection_prompt;
  const promptPath = pointer(path, "reflection_prompt");
  if (!isRecord(prompt)) {
    issue(errors, promptPath, "Expected an object.");
    return true;
  }

  const promptKeys = ["prompt_id", "text", "related_claim_ids"];
  checkObjectShape(prompt, promptPath, promptKeys, promptKeys, errors);
  if (hasOwn(prompt, "prompt_id")) {
    checkString(prompt.prompt_id, pointer(promptPath, "prompt_id"), errors, {
      pattern: ID_PATTERNS.prompt,
    });
  }
  if (hasOwn(prompt, "text")) {
    checkString(prompt.text, pointer(promptPath, "text"), errors, {
      minLength: 1,
      maxLength: 1000,
    });
  }
  if (hasOwn(prompt, "related_claim_ids")) {
    checkStringArray(
      prompt.related_claim_ids,
      pointer(promptPath, "related_claim_ids"),
      errors,
      {
        itemPattern: ID_PATTERNS.claim,
        minItems: 1,
        unique: true,
      }
    );
  }
  return true;
}

function validateSchema(
  value: unknown,
  errors: CaveReturnValidationIssue[]
): value is CaveReturnV1 {
  if (!isRecord(value)) return false;

  const initialErrorCount = errors.length;
  const rootKeys = [
    "schema_version",
    "result_id",
    "event_id",
    "returned_at",
    "outcomes",
    "cave_guidance",
  ];
  checkObjectShape(value, "", rootKeys, rootKeys, errors);

  if (hasOwn(value, "schema_version") && value.schema_version !== "1.0.0") {
    issue(errors, "/schema_version", "Expected schema version 1.0.0.");
  }
  if (hasOwn(value, "result_id")) {
    checkString(value.result_id, "/result_id", errors, {
      pattern: ID_PATTERNS.result,
    });
  }
  if (hasOwn(value, "event_id")) {
    checkString(value.event_id, "/event_id", errors, {
      pattern: ID_PATTERNS.event,
    });
  }
  if (hasOwn(value, "returned_at")) {
    checkDateTime(value.returned_at, "/returned_at", errors);
  }
  if (hasOwn(value, "outcomes")) {
    if (!Array.isArray(value.outcomes)) {
      issue(errors, "/outcomes", "Expected an array.");
    } else {
      if (value.outcomes.length < 1) {
        issue(errors, "/outcomes", "Array must contain at least 1 item.");
      }
      value.outcomes.forEach((outcome, index) => {
        checkOutcome(outcome, pointer("/outcomes", index), errors);
      });
    }
  }
  if (hasOwn(value, "cave_guidance")) {
    checkGuidance(value.cave_guidance, "/cave_guidance", errors);
  }

  return errors.length === initialErrorCount;
}

function schemaError(path: string): CaveReturnValidationIssue {
  return {
    code: "SCHEMA_INVALID",
    path,
    message: `CaveReturn does not match the v1 contract at ${path || "/"}.`,
  };
}

function collectReferenceErrors(
  value: CaveReturnV1,
  selectedEvent: ScenarioEventV1
): CaveReturnValidationIssue[] {
  if (value.event_id !== selectedEvent.event_id) {
    return [
      {
        code: "EVENT_MISMATCH",
        path: "/event_id",
        message: "CaveReturn belongs to a different ScenarioEvent.",
      },
    ];
  }

  const sourceIds = new Set(
    selectedEvent.provenance.sources.map((source) => source.source_id)
  );
  const claimIds = new Set(selectedEvent.claims.map((claim) => claim.claim_id));
  const errors: CaveReturnValidationIssue[] = [];

  value.outcomes.forEach((outcome, outcomeIndex) => {
    outcome.evidence_source_ids.forEach((sourceId, sourceIndex) => {
      if (!sourceIds.has(sourceId)) {
        const path = `/outcomes/${outcomeIndex}/evidence_source_ids/${sourceIndex}`;
        errors.push({
          code: "UNKNOWN_EVIDENCE_SOURCE",
          path,
          message:
            "CaveReturn references an evidence source not present in this event.",
        });
      }
    });
  });

  value.cave_guidance.reflection_prompt.related_claim_ids.forEach(
    (claimId, claimIndex) => {
      if (!claimIds.has(claimId)) {
        const path = `/cave_guidance/reflection_prompt/related_claim_ids/${claimIndex}`;
        errors.push({
          code: "UNKNOWN_CLAIM",
          path,
          message: "CaveReturn references a claim not present in this event.",
        });
      }
    }
  );
  return errors;
}

export function parseCaveReturnJson(
  serialized: string,
  selectedEvent: ScenarioEventV1,
  availableQuestIds: ReadonlySet<string> = new Set()
): CaveReturnParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    return {
      ok: false,
      errors: [
        {
          code: "INVALID_JSON",
          path: "",
          message: "CaveReturn is not valid JSON.",
        },
      ],
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      errors: [
        {
          code: "ROOT_NOT_OBJECT",
          path: "",
          message: "CaveReturn must be a JSON object.",
        },
      ],
    };
  }

  if (hasOwn(parsed, "schema_version") && parsed.schema_version !== "1.0.0") {
    return {
      ok: false,
      errors: [
        {
          code: "UNSUPPORTED_VERSION",
          path: "/schema_version",
          message: "CaveReturn version is unsupported. Expected 1.0.0.",
        },
      ],
    };
  }

  const errors: CaveReturnValidationIssue[] = [];
  if (!validateSchema(parsed, errors)) {
    return {
      ok: false,
      errors: errors.length > 0 ? errors : [schemaError("/")],
    };
  }

  const referenceErrors = collectReferenceErrors(parsed, selectedEvent);
  if (referenceErrors.length > 0) {
    return { ok: false, errors: referenceErrors };
  }

  const warnings: CaveReturnValidationWarning[] = [];
  if (!availableQuestIds.has(parsed.cave_guidance.quest_candidate_id)) {
    warnings.push({
      code: "QUEST_CANDIDATE_UNMAPPED",
      path: "/cave_guidance/quest_candidate_id",
      message:
        "Suggested quest is not available in this Cave; the result remains informational.",
    });
  }

  return { ok: true, data: parsed, warnings };
}
