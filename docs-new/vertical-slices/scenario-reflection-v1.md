# Scenario Reflection v1

**Status:** Verified for the local fixture-based Scenario Reflection path.
Broader integration and acceptance coverage remain limited as described below.

## Goal

Prove one Cave-owned learning loop: **observe → reflect → recognize a pattern
→ grow a TELE-TREE branch → save → reload → remember**, without changing the
existing Phase 1 root-tree progression.

## Player flow and prerequisites

The existing Phase 1 route remains authoritative. Its first TELE-TREE root is
still created by `growFirstTeleTree()`. The Scenario Room is available after
that root exists. Reflection Branch growth additionally requires:

1. A saved Cave reflection linked to the known fictional event and unverified
   claim.
2. The Hall of Echoes Pattern Fragment.
3. The Phase 1 root branch.

The Cave checkpoint stores the reflection and branch provenance. Replaying
growth after reload preserves the existing branch rather than creating a
duplicate.

## Ownership boundaries

- **Bridge:** versioned ScenarioEvent and CaveReturn contracts plus fictional
  fixtures. These are contract artifacts, not a live runtime connection.
- **Cave:** evidence review, private reflection, quest decisions, XP, and
  checkpoint persistence.
- **Hall of Echoes:** Pattern Fragment progression.
- **TELE-TREE:** Reflection Branch state and provenance.
- **Checkpoint:** version 4 persistence, with migration from versions 1–3.

No player reflection text is sent to Bridge or simulation modules. The Cave
uses a local mirror of the fictional fixture; simulation outcomes are
illustrative. No live feeds or WW3 College, BIG_ANIMAL, or Renzo-Hacker-Lab
adapters are connected.

## Validation recorded

- `npm run build` — passed; Vite reported a large-chunk performance warning.
- `npm run test:unit` — 48 tests passed, including branch guards, replay,
  checkpoint round-trip, checkpoint migration, and learning-record validation.
- `npm run test:health` — browser route and reload flow passed, including
  reflection and branch persistence. The optional Hub telemetry endpoint
  returned HTTP 502; it did not block gameplay.
- `python -m unittest discover -s tests -v` in Renzoverse-Bridge — 11 tests
  passed.

This verifies the local Cave experience and the Bridge contract tests
independently. It does **not** verify a Bridge-to-Cave runtime handoff.

## Latest local verification note

Two earlier `npm run test:health` runs passed: one test in approximately
1.8 minutes and the repeat run in approximately 2.5 minutes. The tested
journey reaches the Reflection Branch, checks its visible Quest Journal
status, opens the Scenario Room disclosure to check its message, and checks
the status and message again after reload.

One earlier Shadow Wall timeout involved a test synchronization mismatch:
puzzle completion changes the target label from `Shadow` to `Bird`. The test now
accepts either label while checking chamber completion; it does not explicitly
assert the transition itself. The disclosure is opened before asserting its
otherwise hidden message.

The health test checks the canvas and earlier Cave progression, then hides the
3D view for the later Hall, Basin, and reflection steps; it uses accessible
controls for major route actions. It does not prove a complete 3D-only
keyboard traversal. The optional Hub `/api/world/v1/current` endpoint returned
HTTP 502 and is not part of this local Cave gate.

Additional recorded checks: 88 unit tests passed, both focused Basin browser
tests passed, and the production build passed with the existing Vite
large-chunk warning. The Basin review's record-only reflection does not itself
grant branch progression; the health journey uses the separate Scenario
Reflection pathway and its existing prerequisites. These results do not prove
a live Bridge handoff or educational effectiveness.

The original isolated checkpoint candidate later encountered three full-health
timeouts before reaching Scenario Reflection. After the offscreen-rendering
change, a refreshed source-isolated candidate passed 74 unit tests, the build,
and 10 browser checks: three Basin journeys, one health journey, and one
viewport check, each run twice. The original frame-stall cause remains unknown.
The candidate reused installed dependencies and was not a clean install; the
health-path limitations above still apply. See the
[Basin test plan](./basin-evidence-adventure-v1-test-plan.md) for the chronology
and remaining acceptance work.

The standalone process telemetry recorder contract has focused unit tests,
but gameplay telemetry is not wired or verified.

## Additional edge-case tests to consider

Existing tests cover a missing root, missing reflection, missing Hall Pattern,
malformed branch requests, replay idempotency, checkpoint save/reload, and
reflection input validation. Useful follow-ups:

- Corrupt or mismatch branch provenance (event, prompt, or pattern reference)
  and verify the branch is removed while valid Phase 1 progress is preserved.
- Load an invalid reflection record alongside a valid root; verify related
  quests and branch state are cleared, XP is reconciled once, and a notice is
  surfaced.
- Simulate unavailable or quota-limited browser storage; verify failed saves
  do not advance quest, XP, or branch state, and that retrying after storage is
  available succeeds.
- Replay the branch event after checkpoint reload and verify the player-facing
  XP and quest completion are not granted twice.

## Proposed next vertical slice: validated Cave Return handoff

The standalone validator is implemented and unit-tested; a Cave import and
display handoff remains proposed.

Use one existing fictional Bridge fixture as input to a Cave-owned import
boundary. Validate the version, event/evidence references, allow-listed
outcomes, and advisory quest candidate before displaying the illustrative
result. Keep reflection, quest completion, XP, TELE-TREE growth, and saving
under Cave ownership.

The proof should cover valid fixture import, rejected/mismatched payloads, and
the rule that merely importing a CaveReturn cannot grant progression. Keep it
fixture-only: no live news, network adapter, or calls into simulation
repositories. See the [CaveReturn Validation v1 spec](cave-return-validation-v1.md)
for validation criteria, focused tests, acceptance checks, and explicit
non-goals.
