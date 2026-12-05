# CaveReturn Validation v1 — Fixture-Only Slice

**Status:** Pure validator implemented and verified; result display and the
complete fixture-only slice remain Proposed.

## Goal

Validate and display one fictional `CaveReturnV1` document without allowing
the document to advance Cave progression. This proves the Cave's input
boundary separately from the Scenario Reflection v1 quest and reward flow.

## Fixture and contract profile

The authoritative JSON Schema and fictional response are maintained in
Renzoverse-Bridge:

- `bridge/contracts/cave_return.v1.schema.json`
- `bridge/fixtures/cave_return.fictional.json`

The Cave may keep a local test fixture mirror, but it must parse serialized
JSON as untrusted input; do not validate only a typed TypeScript literal or
copy a second, divergent schema into the Cave.

| Object | Required profile |
|---|---|
| Root | `schema_version`, `result_id`, `event_id`, `returned_at`, non-empty `outcomes`, and `cave_guidance`; no unknown properties |
| Outcome | Allow-listed `module_id` and `status`, bounded summary, indicator changes, evidence source IDs, uncertainty notes; no unknown properties |
| Indicator change | `before` and `after` are numbers from 0 through 1; non-empty bounded rationale |
| Guidance | Advisory `quest_candidate_id` and a reflection prompt with bounded text and unique related claim IDs |
| Cross-references | Event ID, source IDs, and claim IDs resolve against the selected fictional ScenarioEvent |

Use the Bridge schema's patterns, enums, required fields, length/range limits,
and unique-reference rules as the structural source of truth. The Cave does
not vendor a second JSON Schema; the executable checks mirror the current
contract and must be updated with it. Semantic event-link checks are Cave-side
validation.

## Fixture-only flow

1. Read the checked-in Cave fixture mirror as serialized JSON and decode it to
   `unknown`.
2. Validate the structure against CaveReturn v1, then verify event/source/
   claim references against the known fictional ScenarioEvent.
3. On success, display summaries, indicators, evidence references, and
   uncertainty notes, clearly labeled fictional/illustrative.
4. On rejection, return errors and display no partial result.

There is no network request, live-feed import, Bridge runtime connection, or
simulation-repository call in this slice.

## Validator result and rejection messages

The pure validator is
`parseCaveReturnJson(serialized, selectedEvent, availableQuestIds?)`. It
consumes serialized JSON as untrusted input and returns either a validated
`CaveReturnV1` with warnings or structured errors containing a stable code,
JSON Pointer path, and safe message. It reads no Cave progression and changes
no state. The optional quest-ID set is advisory only; an unmapped candidate
returns a warning and cannot complete a quest.

| Code | Trigger | User-facing message |
|---|---|---|
| `INVALID_JSON` | Serialized input cannot be parsed | “CaveReturn is not valid JSON.” |
| `ROOT_NOT_OBJECT` | Parsed value is null, an array, or a primitive | “CaveReturn must be a JSON object.” |
| `UNSUPPORTED_VERSION` | `schema_version` is not `1.0.0` | “CaveReturn version is unsupported. Expected 1.0.0.” |
| `SCHEMA_INVALID` | Required field, type, enum, format, bound, uniqueness, or extra-field violation | “CaveReturn does not match the v1 contract at {path}.” |
| `EVENT_MISMATCH` | `event_id` differs from the selected event | “CaveReturn belongs to a different ScenarioEvent.” |
| `UNKNOWN_EVIDENCE_SOURCE` | An outcome references an unknown source ID | “CaveReturn references an evidence source not present in this event.” |
| `UNKNOWN_CLAIM` | Prompt references an unknown claim ID | “CaveReturn references a claim not present in this event.” |

`QUEST_CANDIDATE_UNMAPPED` is a warning, not a rejection: “Suggested quest is
not available in this Cave; the result remains informational.” Never include
raw serialized input, stack traces, or player reflection text in errors.
Return schema errors before semantic checks; skip semantic checks when the
root shape or event link is invalid.

## Focused validator test cases

The initial CV cases use the canonical CaveReturn v1 field names. Older
illustrative snippets that use `scenario_id`, `module_results`, or
`evidence_refs` are not this contract; the producer schema uses `event_id`,
`outcomes`, and `evidence_source_ids`.

The following cases are implemented in
`frontend/cave-ui/src/tests/caveReturnValidation.test.ts`. They assert error
code/path, not only a false boolean:

| Test case | Input variation | Expected |
|---|---|---|
| `CV-01` `accepts_fictional_fixture` | Serialized Cave fixture mirror | Valid value; all outcomes retain their declared illustrative statuses |
| `rejects_invalid_json` | Truncated JSON text | `INVALID_JSON`; no partial value |
| `rejects_non_object_root` | `null`, array, string, or number | `ROOT_NOT_OBJECT` |
| `rejects_unsupported_version` | Version `2.0.0` | `UNSUPPORTED_VERSION` |
| `CV-02` `rejects_missing_required_field` | Remove `result_id` | `SCHEMA_INVALID` at `/result_id` |
| `rejects_missing_or_extra_fields` | Add `xp_award`, remove an outcome's `evidence_source_ids` | `SCHEMA_INVALID` with failing JSON Pointer |
| `CV-03` `rejects_event_mismatch` | Well-formed but different `event_id` | `EVENT_MISMATCH` at `/event_id` |
| `CV-04` `rejects_missing_evidence_references` | Remove required `evidence_source_ids` from an outcome | `SCHEMA_INVALID` at the field path |
| `CV-05` `rejects_gameplay_mutation_fields` | Add XP/quest mutation fields | `SCHEMA_INVALID`; no partial value |
| `CV-06` `keeps_unknown_quest_candidate_advisory` | Candidate absent from the known quest set | Valid result plus warning; no quest completion |
| `rejects_bad_ids_and_timestamp` | Malformed result/event/prompt ID or invalid `returned_at` | `SCHEMA_INVALID` |
| `rejects_invalid_outcome_values` | Unknown module/status, empty outcomes, or out-of-range indicator | `SCHEMA_INVALID` |
| `rejects_duplicate_references` | Duplicate evidence or related claim IDs | `SCHEMA_INVALID` |
| `rejects_unknown_evidence_source` | Unknown outcome evidence ID | `UNKNOWN_EVIDENCE_SOURCE` |
| `rejects_unknown_related_claim` | Unknown prompt claim ID | `UNKNOWN_CLAIM` |
| `does_not_mutate_event_or_gameplay_state` | Valid and invalid inputs | Selected event remains unchanged; parser returns no XP, quest, Hall, branch, reflection, or checkpoint mutations |

The focused validator suite passes 11 tests. The current full Cave unit suite
passes 88 tests, including the optional Bridge fixture-parity check, and
`npm run build` succeeds. The production build reports the existing large
JavaScript chunk warning. The schema itself is not automatically executed
against the validator in the Cave test suite; Bridge remains authoritative,
and contract changes must update the Cave checks and tests.

Add one component test that checks the visible rejection notice, that no
partial outcome renders, and that HTML-like summary text is rendered
literally. Keep Bridge schema/fixture tests as a separate producer-side check.

## Acceptance checklist

- The validator consumes serialized JSON as untrusted input and enforces the
  Bridge v1 field, pattern, enum, length, range, uniqueness, and format rules.
- Event, source, and claim references are checked against the selected event.
- Valid results are ready to render with provenance and uncertainty visible;
  CaveReturn display integration is not implemented.
- Invalid results produce structured, user-safe errors and no partial data.
- An unknown quest suggestion is advisory only and does not complete it.
- Neither success nor failure changes progression or persistent state.
- Cave and Bridge tests pass independently; documentation does not claim a
  live integration.

## Out of scope

Live news, remote URLs, authentication, runtime Bridge services, calls to
WW3 College/BIG_ANIMAL/Renzo-Hacker-Lab, quest completion, XP, branch growth,
checkpoint writes, and persistence of return data.
