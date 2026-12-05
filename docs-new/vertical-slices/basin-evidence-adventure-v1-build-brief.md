# Basin Evidence Review v1 — Build Brief

**Status:** Implemented; local browser paths verified, full acceptance verification in progress  
**Owner:** Cave learning experience  
**Target:** Extend the existing Scenario Room; do not build a new region

## Player promise

> The Cave rewards improved reasoning, not correct answers.

The player enters a mystery, tests a provisional explanation against evidence,
and leaves with a clearer account of what is known and what remains uncertain.
The Cave rewards evidence-aware revision, not guessing the answer the designer
expects. Reflection is voluntary; the game does not claim to read or diagnose
the player's mind.

The Cave rewards engagement with the learning process, not a predetermined
conclusion. Players may reach different evidence-supported conclusions or
decide that uncertainty remains.

## System guiding principles

- Treat reports, observations, hypotheses, model outputs, and established
  facts as distinct; a pattern or confidence value is not proof.
- Keep missing information and uncertainty visible. Mark proposed evidence
  as something to seek, not something already collected.
- Let simulations and telemetry inform inquiry without deciding for the
  player or claiming to know what the player thinks.
- Keep judgment and responsibility with the player; preserve the options to
  keep, revise, qualify, or withhold.
- Keep integrations bounded and add them only when they strengthen a
  demonstrated learning adventure.

## Adventure pitch

Two fictional basin stations missed their reporting windows. A source note
claims a maintenance notice was published before the reporting gap, but the
fixture lacks the source payload and a verifiable gap timestamp, so that
sequence cannot be independently checked. A rumor blames an upstream
diversion, but the fixture does not establish a cause or a change in water
availability. The player chooses what to investigate, uncovers the limits of
each claim, and decides whether to keep, revise, qualify, or withhold judgment.

The mystery must stay faithful to the checked-in
`evt-basin-resilience-01` ScenarioEvent and its matching CaveReturn fixture.
Do not present the alternate "Three-Day Basin Lag" story, sabotage, or a
three-day water interruption as fixture facts.

## Player journey

1. **Enter the Shadow Wall:** encounter the missed reports and open source notes.
2. **Form a working hypothesis:** choose a possible explanation or
   "insufficient evidence." The choice is provisional and ungraded.
3. **Choose the Rune of Comparison:** compare claim categories, source
   references, confidence annotations, and uncertainties.
4. **Inspect the result:** show CaveReturn outcomes as fictional,
   illustrative fixture data, not a live simulation or independent proof.
5. **Cross-check evidence:** select relevant claims and sources; distinguish
   reported observations, unverified claims, and analysis.
6. **Revise the assessment:** keep, revise, qualify, or withhold judgment.
   Keep the evidence visible and do not label a belief correct or incorrect.
7. **Reflect or skip:** optionally save a player-authored reflection through
   the existing Cave-local pathway.
8. **Return to the Cave:** existing Hall, root, reflection, and TELE-TREE
   prerequisites remain the only progression gates.

## Player-flow draft

### 1. The silent reports

**Cave voice:** “Two basin stations missed their scheduled reports. A source
note claims a maintenance notice was published before the reporting gap, but
we cannot independently check that sequence from these records. A rumor
blames an upstream diversion. The water’s status is not established by these
reports. What will you investigate?”

Show four evidence cards: the missed reports, the source's maintenance-sequence
claim, the diversion rumor, and the analysis limit. Each card opens its
fictional source and displays its claim category and fixture confidence
annotation. Avoid dramatic copy that turns a source claim or rumor into an
independently verified fact.

### 2. A working theory, not a verdict

**Prompt:** “Which explanation should we examine first?”

Offer planned maintenance, hardware failure, communications loss, upstream
diversion, and **not enough evidence yet**. Label the selection “working
hypothesis.” Make clear it is not scored and can be changed after reviewing
evidence.

### 3. Choose the Rune of Comparison

**Cave voice:** “This rune compares the records you have. It cannot reveal a
cause that the records do not contain.”

The player activates the Rune of Comparison / Evidence Cross-Check. Do not
show other runes as usable tools in this first adventure.

### 4. Lay the records side by side

Present the existing local CaveReturn outcomes as **fictional illustrative
results**. Let the player open evidence references and uncertainty notes.
Use clear labels such as “reported observation,” “unverified claim,” and
“analysis”; distinguish those labels visually and in accessible text.

### 5. Decide what the evidence supports

**Prompt:** “What changed after the comparison?”

Show the starting hypothesis beside the selected evidence. Offer **keep**,
**revise**, **qualify**, and **withhold judgment**. Do not display a correct
answer, score, or penalty. If the player selects insufficient evidence,
explain that this is a reasoned conclusion when the fixture cannot establish
a cause.

### 6. Reflect—or continue

**Prompt:** “What evidence shifted your view? What remains uncertain?”

The interface states that reflection is optional, never scored, and not used
to infer or diagnose the player's thoughts. The player may write and
explicitly save a reflection, or skip. A failed save must be visible; it must
not pretend to succeed or advance progression. Skipping ends the review
normally but does not count as a saved reflection for the existing Reflection
Branch.

### 7. Return with a clearer map

**Cave voice:** “You have not proved a cause. You have found what the records
support—and where their light ends.”

Return to the existing Cave flow. The experiment grants no XP, quest
completion, Hall fragment, or TELE-TREE growth. Only an explicitly saved
reflection may update the existing local learning record in the checkpoint.
Existing root, saved-reflection, and Hall Pattern rules continue to govern any
later branch growth.

## Scope and boundaries

### In scope

- One deterministic, fictional, local-fixture experiment in the existing
  Scenario Room.
- A transient session for hypothesis, tool, evidence selection, assessment,
  and unsaved reflection.
- Source and uncertainty presentation, accessible controls, and clear,
  user-visible save or validation failures.
- Reuse of the existing local `ScenarioLearningRecord` save pathway and
  existing Cave-owned progression guards.

### Out of scope

- New world regions, live Bridge calls, network requests, or calls to
  simulation repositories.
- Parsing or importing external CaveReturn JSON. The separate
  **CaveReturn Validation v1** parser is implemented independently; this
  local-fixture experience does not accept external CaveReturn input or
  display live runtime results.
- Checkpoint schema changes, persistence of partial experiment state, new XP,
  quest rewards, Hall fragments, or TELE-TREE growth from the experiment.
- Claims that the experience improves learning until a separate,
  consent-based playtest records a method and results.

## Adventure acceptance criteria

Every criterion is a release gate for this slice. A design statement or code
presence alone does not satisfy it; the named test or observed check must pass.

| ID | Acceptance criterion | Owner | Required proof |
|---|---|---|---|
| `AC-01` | Display fixture observations and claims distinctly from the player's working hypothesis. Keep the Cave mirror aligned with the canonical event where the Bridge fixture is available. | Scenario Presentation Layer | Fixture parity test plus browser assertions that fixture claims and player hypothesis are separate. |
| `AC-02` | Surface open uncertainties and confidence annotations clearly; never present fixture confidence as calibrated probability or rumor as fact. | Scenario Presentation Layer | Content assertion and browser review of uncertainty/source notes. |
| `AC-03` | Keep evidence, inference, and the player's provisional conclusion distinct in the view and state. | Scenario Presentation Layer | Fixture-grounded unit assertion and browser assertion for the distinct labels. |
| `AC-04` | Support creating a provisional hypothesis before or during investigation, including insufficient evidence. | Learning Loop | State test proves the choice is ungraded and can be changed without penalty. |
| `AC-05` | Support selecting the Rune of Comparison as the first safe investigative tool and explain its limits. | Learning Loop | Browser assertion covers selection and capability/limitation text. |
| `AC-06` | Run the bounded, deterministic local-fixture experiment without external parsing or live service calls; completing it alone grants no progression. | Learning Loop | End-to-end flow assertion plus before/after XP, quest, Hall, and branch snapshots. Any checkpoint change must come only from an explicit reflection save. |
| `AC-07` | Allow the player to update, keep, or qualify a belief, or withhold judgment, without requiring a predetermined conclusion. | Learning Loop | RS-01 through RS-04 prove evidence-referenced assessments complete without answer-based penalties. |
| `AC-08` | Present voluntary, player-authored reflection prompts without claiming to read, diagnose, or score the player's mind. | Reflection System | Browser path verifies prompt wording, skip action, and absence of inference about the player. |
| `AC-09` | Persist an explicitly saved reflection through the existing Cave-local record; surface save failure without success-shaped fallback. | Reflection System | Existing record/checkpoint tests plus focused save-failure test. |
| `AC-10` | Enforce the existing root, saved-reflection, and Hall Pattern preconditions for Reflection Branch growth. | TELE-TREE | Existing branch prerequisite tests pass unchanged; the adventure does not grant growth directly. |
| `AC-11` | Keep Reflection Branch growth idempotent across replay; do not duplicate a branch or reward. | TELE-TREE | Existing branch replay test passes unchanged after the adventure integration. |
| `AC-12` | Preserve existing Cave, reflection, and TELE-TREE checkpoint serialization and save behavior; do not add experiment session fields to checkpoint v4. | Checkpoint System | Existing checkpoint round-trip tests pass; snapshot diff shows no partial experiment state added. |
| `AC-13` | Restore valid saved state after reload and reject orphaned branch state without losing unrelated valid Cave progress. | Checkpoint System | Existing migration/hydration tests plus `orphaned_branch_is_rejected_without_discarding_valid_progress`; browser reload verifies saved reflection. |
| `AC-14` | Make zero live Bridge, simulation, or external-target calls from the experiment. | Boundary Enforcement | Playwright request observation confirms no experiment-originated external request; local assets are allowed. |

## Priority for the first three criteria

1. **`AC-01` — Separate fixture claims from player hypothesis.** Establish
   the evidence display boundary before adding an interpretation UI.
2. **`AC-02` — Make uncertainty visible.** Protect truthful framing before
   adding dramatic presentation.
3. **`AC-03` — Separate evidence from inference.** Ensure the interface never
   implies that a rumor or player theory is an observed fact.

These were the first implementation and test priorities; the current
verification state is recorded below. The detailed test cases and remaining
execution order are in the
[Basin Evidence Review v1 test plan](./basin-evidence-adventure-v1-test-plan.md).

## Verification status at brief creation

| Evidence class | Current evidence | What it does not prove |
|---|---|---|
| **Verified baseline** | On 2026-12-03, `npm run test:unit` passed 60 tests, including the optional local fixture-parity check; `npm run build` completed successfully. | The production build reports the existing large-bundle warning. The browser health run was interrupted before completion. These results do not verify the proposed progressive experiment UI. |
| **Verified prior behavior** | Existing tests cover Phase 1 progression, Hall ordering, checkpoint restoration, optional reflection storage, and replay-safe Reflection Branch guards. | They do not prove the new hypothesis/tool/evidence/revision flow. |
| **Proposed** | This build brief and the detailed Learning Loop v1 design define the new experiment and its acceptance gates. | `AC-01` through `AC-09` and `AC-14` still need new-flow implementation and verification. `AC-10` through `AC-12` have existing baseline coverage to preserve; `AC-13` also needs an explicit orphaned-branch rejection test. |

## Current implementation status

The Basin flow now has a pure transient state model, a progressive Scenario
Room UI, evidence/source inspection, all four unscored assessment options,
optional reflection, and a record-only save path. The existing
Scenario Reflection v1 save-and-progression path remains available separately.
Checkpoint v4 is unchanged; transient review state is not persisted.

Earlier working-tree evidence and the later isolated-candidate results:

- `npm run test:unit`: 90 tests pass, including the six CaveReturn CV cases,
  reasoning-state and fixture-category cases, record-only persistence, and
  orphaned-branch recovery.
- `npm run build`: passes and emits both Cave and InfoComp entries; the
  existing large-bundle warning remains.
- `npx playwright test basin-evidence-review.spec.ts --workers=1`: three
  focused browser tests pass in each of two runs, including saved/failed
  reflection, skip/reload, and unchanged checkpoint behavior. Request
  observation in the save-path test found no external HTTP(S) requests.
- `npm run test:health`: the full local health path passed twice, once in
  approximately 1.8 minutes and again in approximately 2.5 minutes. It
  reaches Basin review and the separate Scenario Reflection pathway, checks
  the visible Reflection Branch quest status and expanded disclosure message,
  and checks them again after reload.
- The Shadow Wall locator now follows the `Shadow` to `Bird` target-label
  change after puzzle completion and verifies chamber completion, but does not
  explicitly assert the transition itself. The
  health test hides the 3D view during later Hall, Basin, and reflection steps
  after earlier Cave progression checks; major route actions use accessible controls.
  It does not prove a full 3D-only keyboard traversal.
- The optional Hub `/api/world/v1/current` endpoint returned HTTP 502 during
  health checks and is excluded from the local Cave gate.
- The original isolated checkpoint candidate passed unit, build, and focused
  Basin checks, but three full-health attempts timed out on early UI actions.
  After the offscreen-rendering change, a refreshed source-isolated candidate
  passed 74 unit tests, the base-config build, and 10 browser checks: three
  Basin journeys, one health journey, and one viewport check, each run twice.
  It reused installed dependencies, and the original frame-stall cause remains
  unknown; the Shadow/Bird locator correction does not establish that cause.
  See the [test plan](./basin-evidence-adventure-v1-test-plan.md) for exact
  results and limitations.

The observed local browser paths are **Verified**; the slice remains
**Implemented (Partially Verified)** as a whole until every named acceptance
gate is substantiated. AC-13 now has an explicit orphaned-branch unit case.
The Basin review's record-only reflection does not itself grant progression;
the separate Scenario Reflection pathway retains the existing branch
prerequisites. Keep learning effectiveness unverified until a consent-based
playtest is conducted.

## Implementation order

1. Confirm stable fixture and source IDs; keep cross-repository parity optional
   for Cave builds.
2. Implement a small, pure transient state model and its guards.
3. Add the progressive screens to the existing Scenario Room.
4. Reuse the optional reflection save path and existing progression gates.
5. Add focused tests for every `AC-*` gate, then run the existing suite,
   browser flow, and production build.
6. Update the status ledger only from recorded test/runtime evidence. Keep
   learning effectiveness **unverified** until a playtest is conducted.

## Status transition

Keep this slice **Implemented (Partially Verified)** until every acceptance
gate has its required proof. The repeat health regression gate passed; those
passes alone do not establish every acceptance criterion.

The detailed interaction and verification matrix remain in
[Learning Loop v1](./learning-loop-v1.md). The separate
[CaveReturn Validation v1](./cave-return-validation-v1.md) parser is
implemented for future untrusted CaveReturn input; its result display remains
outside this local-fixture slice. The
[test plan](./basin-evidence-adventure-v1-test-plan.md) records current
acceptance evidence and remaining verification work.
