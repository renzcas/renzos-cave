# Basin Evidence Review v1 — Test Plan

**Status:** Implemented; focused and local health browser paths pass, full acceptance verification remains in progress  
**Related build brief:** [Basin Evidence Review v1](./basin-evidence-adventure-v1-build-brief.md)

## Test objective

Prove that the Basin Evidence Review presents the fixture honestly, lets the
player reason without answer scoring, preserves existing save/progression
boundaries, and runs without a live Bridge or simulation dependency.

This plan verifies software behavior, not educational effectiveness. A claim
that players improve at evaluating evidence requires a separate,
consent-based playtest with a recorded method.

## Proposed one-tester cold paper check — not run

This is a brief clarity check for the paper-only *The Missing Reports* idea,
not a test of the Basin UI or evidence of learning effectiveness. One
consenting volunteer is enough to start; allow about five minutes. Use only
the short prompt below, without the build brief, design explanation, or
suggested answer choices.

Before starting, confirm the volunteer is comfortable participating. Say:

> This is a short paper-only concept check. I am testing whether the wording is
> clear, not testing you. Please read the prompt and answer in your own words.
> You can skip anything or stop at any time. I will not explain or hint while
> you read.

Have the prompt and a timer ready. Think-aloud is optional; note pauses or
re-reads without interrupting.

> Two fictional basin stations missed scheduled reporting windows. A source
> note claims a maintenance notice was published before the reporting gap, but
> the source payload and a verifiable gap timestamp are unavailable, so that
> sequence cannot be independently checked. A rumor suggests an upstream
> diversion; the reports do not establish a cause or a change in water
> availability.
>
> What would you ask the Basin team to check next, and what would that record
> help establish?

Ask, without correcting or leading:

1. What do these notes support?
2. What remains unknown or not established?
3. What record would you request next, and what question would it help answer?
4. Would you try another short case? Why or why not?

Record brief anonymous notes in the participant's own words: whether they
separate the source claim from verified chronology, distinguish missing data
from an unestablished cause, and name a useful next record. Do not request
probability estimates, score the participant, or suggest candidate records
before hearing their answer. If they choose to stop, stop immediately.

### Cold-read run log — The Missing Reports (paper-only)

- **Date / anonymous tester label:** [YYYY-MM-DD / Tester 1]
- **Consent confirmed:** [Yes / No — do not proceed without consent]
- **Read time:** [mm:ss]
- **Unprompted pauses, re-reads, or comments:** [brief notes]
- **What the tester says is supported:** [their words]
- **What they say remains unknown:** [their words]
- **Next record requested and why:** [their words]
- **Would they try another case? Why or why not?:** [their words]
- **Clarity notes / wording to revisit:** [brief notes]

This single check can reveal wording confusion or initial curiosity only. It
does not validate learning, demand, or usability across players. Keep the idea
**Proposed** and paper-only regardless of the result; report it as unrun until
a real participant completes it.

## Test levels and scope

| Level | Purpose | Scope |
|---|---|---|
| Unit | Prove deterministic fixture-reference checks, state transitions, and no-progression invariants. | Local fixture and pure Cave learning-flow state. |
| Browser | Prove player-visible wording, the full journey, keyboard use, error states, and absence of Bridge/simulation calls. | Cave UI running locally with Playwright. |
| Persistence | Prove that only the existing saved learning record survives reload; transient experiment choices reset. | Existing Cave checkpoint adapter and branch guards. |
| Build/regression | Prove the existing Cave remains type-safe and buildable after the slice. | Unit suite, browser flow, and production build. |
| Optional cross-repository parity | Compare Cave fixture mirrors with Bridge's canonical fixtures when both checkouts exist. | Existing optional parity test; must not become a Cave build dependency. |

## Owner accountability

Each of the 14 `AC-*` criteria has exactly one accountable owner.
Collaborating systems may contribute proof but do not become additional
owners.

| Criterion | Accountable owner | Responsibility |
|---|---|---|
| `AC-01` | Scenario Presentation Layer | Display fixture observations and claims distinctly from the player's working hypothesis. |
| `AC-02` | Scenario Presentation Layer | Surface uncertainty and confidence annotations without overstating what they prove. |
| `AC-03` | Scenario Presentation Layer | Keep evidence, inference, and the player's conclusion distinct. |
| `AC-04` | Learning Loop | Support a provisional hypothesis before or during investigation. |
| `AC-05` | Learning Loop | Support choosing a safe tool and explain its limits. |
| `AC-06` | Learning Loop | Run the bounded local-fixture experiment without progression side effects. |
| `AC-07` | Learning Loop | Allow updating, keeping, or qualifying a belief without a preferred answer. |
| `AC-08` | Reflection System | Provide voluntary, player-authored reflection without mind-reading or scoring. |
| `AC-09` | Reflection System | Persist optional reflection through the existing Cave-local save path. |
| `AC-10` | TELE-TREE | Enforce root, saved-reflection, and Hall Pattern branch prerequisites. |
| `AC-11` | TELE-TREE | Keep branch growth idempotent across replay. |
| `AC-12` | Checkpoint System | Preserve serialization and save behavior for existing Cave/reflection/tree state. |
| `AC-13` | Checkpoint System | Restore valid state and reject orphaned branch data without losing valid progress. |
| `AC-14` | Boundary Enforcement | Make no live Bridge, simulation, or external-target calls. |

## Priority order for the first three acceptance criteria

These remain the highest-priority content checks for review and future edits:

1. **`AC-01` — Separate fixture claims from the hypothesis.** Prove that
   fixture observations and claims are visible as source content, distinct
   from the player's own working theory.
2. **`AC-02` — Make uncertainty visible.** Clearly show the limits and
   confidence annotations before adding dramatic interpretation.
3. **`AC-03` — Separate evidence from inference.** Ensure neither rumor nor
   player hypothesis is rendered as an observation or official answer.

These are dependency priorities, not claims that every release gate is
verified. The current matrix below records which focused checks now exist.

## Acceptance-criteria test matrix

| Criterion | Owner | Planned test and level | Pass condition | Status |
|---|---|---|---|---|
| `AC-01` | Scenario Presentation Layer | Fixture parity and focused Basin browser flow | Fixture data is kept distinct from the player's working hypothesis. | Implemented; optional Bridge mirror parity and focused browser checks pass. |
| `AC-02` | Scenario Presentation Layer | `uncertainty_and_confidence_are_visible` — browser | Rumor stays unverified; uncertainty is visible; confidence is labeled a fixture annotation, not probability. | Implemented; intro attributes the sequence to a source claim and states the missing payload/timestamp limits; browser asserts this alongside the confidence disclaimer. |
| `AC-03` | Scenario Presentation Layer | `evidence_and_inference_remain_distinct` — unit and browser | Observation, inference, and player conclusion have distinct labels/state; no official answer is shown. | Implemented; unit test locks the fixture's observation/rumor/analysis categories, and browser checks their labels alongside the player's working hypothesis. |
| `AC-04` | Learning Loop | `basinEvidenceReview.test.ts` | Hypothesis can be created before/during review, changed, or left as insufficient evidence without scoring. | Implemented; focused state tests pass. |
| `AC-05` | Learning Loop | `basin-evidence-review.spec.ts` | Rune of Comparison is selectable and says what it can and cannot establish. | Implemented; focused browser assertions check the tool title and stated limits. |
| `AC-06` | Learning Loop | Unit and focused browser progression snapshot | Flow uses local fixtures only and leaves XP, quests, Hall, and branches unchanged. A checkpoint changes only after an explicit reflection save. | Implemented; browser snapshot and record-only reload checks pass. |
| `AC-07` | Learning Loop | `basinEvidenceReview.test.ts` reasoning cases | Updating, keeping, qualifying, and withholding complete without answer-based penalties; skipped investigation is not marked complete. | Implemented; all four assessments and skip behavior pass unit tests. |
| `AC-08` | Reflection System | Basin reflection UI and state tests | Prompt can be skipped; no mind-reading or judgment copy appears; reflection text stays player-authored. | Implemented; browser checks the explicit no-inference/no-diagnosis, no-score prompt, displayed player-selected assessment, and save/skip paths. |
| `AC-09` | Reflection System | `basin-evidence-review.spec.ts` and checkpoint tests | Explicit save restores through the existing record path; failed save does not claim success or advance state. | Implemented; focused save, failure, and reload browser tests pass. |
| `AC-10` | TELE-TREE | Existing `teleTreeBranch.test.ts` prerequisite cases — unit | Branch remains blocked without root, saved reflection, or Hall Pattern. | Implemented; prerequisite tests pass. |
| `AC-11` | TELE-TREE | Existing `teleTreeBranch.test.ts` replay case — unit | Replaying eligible branch growth does not duplicate the branch or reward. | Implemented; replay test passes. |
| `AC-12` | Checkpoint System | Existing `phase1Checkpoint.test.ts` round-trip cases — unit | Existing Cave/reflection/tree state serializes and restores; no new experiment-session fields are persisted. | Implemented; checkpoint and record-only round-trip tests pass. |
| `AC-13` | Checkpoint System | `orphaned_branch_is_rejected_without_discarding_valid_progress` — unit | Valid progress survives hydration; orphaned branch data is rejected without discarding unrelated valid progress. | Implemented; focused checkpoint regression test passes. |
| `AC-14` | Boundary Enforcement | Focused Basin Playwright request observation | Experiment sends no external, Bridge, simulation, or live-target request. Local app assets and unrelated optional Hub telemetry are excluded. | Implemented on the inspected path: the experiment component makes no network calls and saves through the local checkpoint callback; the browser observed no non-local HTTP(S) requests. Optional Hub traffic is unrelated and excluded. |

## Basin Evidence Review v1 verification note

**Status:** Implemented (Partially Verified); complete acceptance-gate
reconciliation is outstanding.

On 2026-12-04:

- `npm run test:unit`: 89 passed, including RS-01–RS-05, CV-01–CV-06, and
  the standalone PT-01–PT-05 recorder tests. The unit runner is Node's
  built-in `node:test`, not Vitest.
- `npm run build`: passed; Vite reports the existing large-chunk warning.
- `npx playwright test basin-evidence-review.spec.ts --workers=1`: passed
  twice, 3/3 tests in each run (approximately 54 and 66 seconds). The
  focused tests use a seeded checkpoint and exercise save, failure, reload,
  early exit, reflection skip, and checkpoint equality for different
  assessments. The first attempted Windows-path selector found no tests;
  neither passing result relies on that attempt.
- The earlier `npm run test:health` passed twice, one test in approximately
  1.8 minutes and one test in approximately 2.5 minutes. These runs preceded
  the latest test-only changes; the health test itself was unchanged. The
  route reaches Basin review and the separate Scenario Reflection pathway,
  checking visible quest status and the expanded disclosure message before
  and after reload.
- The completion-aware Shadow Wall locator accepts `Shadow` or `Bird` and
  checks chamber completion, but does not explicitly assert the label
  transition. Later Hall, Basin, and reflection steps run with the 3D view
  hidden after earlier Cave progression checks;
  major route actions use accessible controls. This does not establish a
  complete 3D-only keyboard traversal.
- The optional Hub `/api/world/v1/current` endpoint returned HTTP 502 and is
  excluded from the local Cave health gate. During the focused runs its
  upstream connection was refused.

After the later investigation-trail and evidence-notebook UI changes:

- The working-tree build passed with the large-chunk warning. Its Vite
  configuration includes the separate InfoComp entry; this is not an isolated
  checkpoint build.
- The focused Basin state tests passed 7/7. Before the final notebook
  add/remove assertions, the three browser journeys passed once.
- Two post-edit browser runs each passed 2/3. One timed out waiting for the
  assessment radio in the save journey; the other timed out at the same
  control during the leave/skip journey. At that point the browser suite was
  not repeatably green, and the cause of these timeouts was not established.
- Two subsequent instrumented runs of the save journey used an isolated
  candidate and a longer overall test timeout. While the assessment action
  waited, the probe recorded 16/16 and 21/23 half-second samples without
  animation frames. The radio began outside the viewport; in the second run it
  was later scrolled into view and its center hit the input. Both diagnostic
  actions eventually completed. These observations are consistent with
  frame-dispatch delays but do not prove why the standard tests timed out;
  neither instrumented run counts as a browser-gate pass.
- In a further isolated comparison, the tests loaded the 3D avatar and then
  used the existing UI to hide the 3D world before starting Basin. The three
  focused journeys passed twice (3/3 in approximately 30 and 27 seconds).
  This changed test setup and candidate build configuration; it is diagnostic
  evidence of improved reliability under reduced 3D load, not a pass of the
  unchanged working-tree suite or full-health gate, and it does not prove a
  root cause.
- Additional diagnostic probes sampled the assessment radio and label with
  3D active and hidden, adding a two-second observation delay and a longer
  overall test timeout. In one active run, 16 consecutive half-second
  samples saw no frames while the radio's document position and the input and
  label dimensions stayed constant. A hidden-world run saw 20–32 frames per
  sample with the same sampled document position and dimensions. In both,
  25 attribute mutations were recorded in a brief burst after the last sample
  and no child-list mutations were observed. The input was offscreen during
  these samples, so they cannot rule out overlay interception when visible or
  verify stability across consecutive active frames. Both actions eventually
  completed; these probe runs are not standard-gate passes.
- The isolated candidate's full-health gate remained open after the separate
  Ancient Tablet timeouts documented below. No gameplay telemetry was wired.

On 2026-12-04, a later rendering investigation and working-tree change produced
the following results:

- Reducing the candidate renderer's pixel ratio to 0.5 passed five of six
  focused Basin journeys; one still timed out on the assessment radio. This
  altered-resolution diagnostic did not establish a fix or pass a gate.
- A candidate experiment skipped WebGL drawing while the world viewport was
  offscreen. With unchanged tests, six of six focused Basin journeys and two
  full-health journeys passed. These were experimental candidate runs, not
  verification of the original candidate.
- The working tree now skips scene drawing while its viewport is offscreen and
  resumes when visible; scene updates continue and the observer is disconnected
  on disposal. A focused browser check observed WebGL draw calls stop and
  resume across scrolling.
- With the working-tree change, `npx playwright test
  basin-evidence-review.spec.ts health.spec.ts --workers=1 --repeat-each=2`
  passed 10/10: three Basin journeys, the full-health journey, and the new
  viewport check, each twice. The working-tree build passed with the existing
  large-chunk warning and the separate InfoComp Vite entry. The optional Hub
  endpoint remained unavailable.
- A later two-run viewport-check repeat failed once: draw calls still arrived
  during the offscreen observation window. The check was changed to wait for
  an intersection-observer notification before measuring, and the scene now
  processes all queued visibility entries. The revised focused check passed
  4/4. The cause of the earlier failure was not independently established;
  the 10/10 combined run and build preceded these final refinements.
- After those refinements, the same combined working-tree command passed
  10/10 again, including both Basin and full-health journeys twice and the
  viewport check twice. The working-tree build also passed again, still with
  the large-chunk warning and InfoComp entry; optional Hub requests returned
  HTTP 502. These are working-tree results, not isolated-checkpoint results.
- These results are specific to this working tree and environment; they do not
  prove the original frame-dispatch root cause or independently verify the
  proposed checkpoint.
- A refreshed source-isolated candidate then included the original 31 overlays
  plus the refined `WorldScene.js` change, with the current health test and
  base Vite configuration. It reused the working tree's installed dependencies.
  Its unit suite passed 74/74 with local fixture parity, its build passed with
  the large-chunk warning, and the same combined browser command passed 10/10
  (Basin, health, and viewport checks repeated twice). Optional Hub requests
  remained unavailable. These verify the named local paths in this candidate;
  they do not prove the frame-dispatch root cause, a clean dependency install,
  complete 3D-only traversal, or the remaining acceptance criteria.

The earlier successful browser paths are evidence for those runs. The Basin slice remains
**Implemented (Partially Verified)** until all named acceptance proofs are
substantiated. These tests establish software behavior, not learning
effectiveness. Basin record-only reflection does not itself grant branch
progression; the health path separately exercises Scenario Reflection.
The recorder tests exercise its standalone contract only, not gameplay
telemetry; no live Bridge handoff or learning effectiveness is established.

Keyboard accessibility and `npm run test:unit`, `npm run test:health`, and
`npm run build` are cross-cutting release checks. The browser test runs with
the Cave dev server available; these checks do not add acceptance criteria.

## Test data and truth constraints

Use the checked-in fictional event and CaveReturn fixtures. The important
distinctions are:

- Two stations missed reporting windows: `reported_observation`, confidence
  annotation `0.90`.
- A source note claims a maintenance notice was published before the gap:
  `reported_observation`, annotation `0.70`; this sequence is unconfirmed
  because the raw payload and a verifiable gap timestamp are absent.
- An upstream diversion is a rumor: `unverified_claim`, annotation `0.20`.
- The reporting gap alone does not establish a water-availability change:
  `analysis`, annotation `0.95`.

These values are fixture annotations, not calibrated probabilities. Do not
add "three-day interruption" or "sabotage" as test facts.

## Reasoning-versus-answer test cases

There is no answer key and no numeric reasoning score in this slice. These
cases are implemented in `src/tests/basinEvidenceReview.test.ts` as focused
state-transition tests. They check the available assessment and completion
paths; progression and checkpoint boundaries are checked separately in the
browser tests. They do not measure whether a player learned.

| Test ID | Scenario / action | Assertions |
|---|---|---|
| `RS-01` — Changing position is allowed | Start with the provisional `upstream-diversion` rumor hypothesis, compare the fixture, inspect evidence that does not establish a cause, then choose insufficient evidence. | The review succeeds, no penalty or correctness error appears, and the player can continue. Do not introduce sabotage as a fixture fact. |
| `RS-02` — Evidence can reinforce belief | Start with a planned-maintenance working theory, inspect the maintenance-sequence claim, and keep the theory while acknowledging it does not prove causation. | The review succeeds; no revision is required and no reward depends on changing belief. |
| `RS-03` — Uncertainty is valid | Complete comparison and evidence review, then withhold judgment because the fixture does not establish a cause. | The player reaches the normal completion path without a wrong-answer state or penalty. |
| `RS-04` — Different conclusions are allowed | Complete the same evidence-review steps in separate states and choose keep, revise, qualify, or withhold. | Each reaches the unscored completion path; progression invariance is checked separately in browser snapshots. |
| `RS-05` — Skipping investigation does not break flow | Attempt an assessment before comparison, then leave and restart. | The premature assessment is rejected; leaving is not marked complete or saved, and the browser checkpoint remains unchanged. |

These are not tests that the player is objectively wise or learned. They
verify that the game rewards neither a preferred answer nor belief change
alone. TELE-TREE eligibility remains governed by existing root,
saved-reflection, and Hall Pattern rules; the experiment itself does not grow
a branch. The principle “no predetermined conclusion is required” applies
across the loop without adding a fifteenth acceptance criterion.

## Process telemetry proposal

The current verified baseline emits no player-process telemetry. For a
future, explicitly opted-in Learning Loop v1 playtest, the proposed
instrumentation records only that process actions occurred; it does not infer
personal traits or send player choices to Bridge, a simulation, or an AI
service. Process telemetry is observational only: it does not alter
progression, XP, quest completion, TELE-TREE growth, or checkpoint state. No
personal reasoning score is computed.

- Allowed, run-scoped action events: `experiment_started`,
  `hypothesis_created`, `tool_selected`, `evidence_viewed`,
  `evidence_reference_added`, `comparison_completed`,
  `evidence_review_completed`, `belief_revised`, `reflection_skipped`,
  `reflection_saved`, `hall_pattern_completed`, and `experiment_completed`.
- Record only that an action occurred; do not attach selected hypothesis IDs,
  before/after beliefs, reflection content, or a judgment about the action.
- Allowed fields: schema version, ephemeral run ID, sequence number, event
  enum, and bounded source/evidence counts.
- Never collect user IDs, raw hypothesis/reflection text, selected hypothesis
  IDs, inferred confidence, emotional or cognitive labels, or correctness.
- Do not persist the run ID beyond the play session. Emit events only after
  explicit opt-in; do not send events outside the Cave in this slice.
- These events describe which steps occurred. They must not rank players,
  gate progression, personalize judgments, or be presented as proof of
  learning.

If later enabled with opt-in, aggregate only cohort-level process measures:
experiment completion rate, source-inspection count, evidence-review
completion, evidence-reference count buckets, and optional-reflection
participation. Do not treat revision rate, a final conclusion, or Hall
completion as a measure of reasoning quality; changing one's mind is not
inherently better reasoning than keeping a supported hypothesis.

Before any later telemetry is enabled, add tests that prove opt-in is
required, reflection/hypothesis text cannot enter events, telemetry cannot
mutate progression, and no remote request is made. Assess learning outcomes
with a separately approved playtest method rather than treating event counts
as a validated measure of reasoning quality. This telemetry proposal is not
implemented in the current baseline. If included in Learning Loop v1, it
must remain opt-in, local, and process-only.

The PT-01–PT-05 unit tests cover a standalone, opt-in, in-memory event
recorder contract. The recorder is not connected to the Basin view, does not
emit events during gameplay, and has no persistence or network transport;
browser-level integration remains proposed. Closing a run clears its buffer;
later record attempts are intentional no-ops so telemetry cannot interrupt
gameplay.

Process-telemetry test cases for an opt-in implementation:

| Test | Action | Expected proof |
|---|---|---|
| `PT-01` `process_telemetry_is_off_without_opt_in` | Open and complete an experiment without opting in. | No telemetry record is created or sent. |
| `PT-02` `process_telemetry_uses_allowlisted_fields` | Opt in and exercise all steps, including saving a reflection. | Records contain only the allowed enums/counts; no hypothesis ID or reflection text appears. |
| `PT-03` `process_telemetry_does_not_score_conclusions` | Repeat identical process steps with different hypotheses and conclusions. | Same process summary; no answer-based score or progression difference. |
| `PT-04` `process_telemetry_is_local_and_run_scoped` | Complete a run and close it. | No remote request occurs; the ephemeral run data is discarded as specified. |
| `PT-05` `process_telemetry_cannot_change_progression` | Compare progression snapshots with telemetry disabled and enabled. | XP, quests, Hall state, branches, and checkpoint values are identical. |

## Remaining verification order

1. Review the acceptance matrix against each criterion's exact required proof;
   add any missing focused checks before promoting the entire slice.
2. Keep 3D-only traversal, live integrations, and educational effectiveness
   separate from the verified local browser paths.

## Next slice: Basin acceptance verification scope

The next bounded slice is verification of the existing Basin Evidence Review,
not new progression, telemetry wiring, or a live integration. Start from the
`AC-01`–`AC-14` required-proof column in the
[build brief](./basin-evidence-adventure-v1-build-brief.md), and record the
specific passing test or observed check for each item. A test's existence or
the two health passes alone is not sufficient proof for every gate.

- Check fixture/source labeling, uncertainty, hypothesis separation, and
  comparison limitations (`AC-01`–`AC-05`).
- Check all four assessment outcomes, skipped investigation and reflection,
  explicit save/failure, and before/after progression and checkpoint boundaries
  (`AC-06`–`AC-09`, `AC-12`).
- Check unchanged branch prerequisites, replay safety, and orphaned-branch
  recovery and reload (`AC-10`–`AC-13`).
- Observe requests during the experiment to substantiate the no-live-service
  boundary (`AC-14`), distinguishing unrelated optional Hub requests.
- Run the relevant focused unit and browser checks, health regression, and
  production build; record commands, results, warnings, and any unproven gate.

The whole Basin slice can be promoted only when each named proof is met.
Full proximity-only 3D traversal, gameplay telemetry, live Bridge/simulation
handoff, Hub availability, and educational effectiveness are outside this
verification scope and must not be inferred from it.

## Player-visible verification gates

These gates summarize the player journey; they supplement rather than replace
the exact `AC-01`–`AC-14` requirements and evidence above.

| Gate | Expected evidence |
|---|---|
| `VG-01` Observe evidence | The local fictional claims, sources, categories, confidence annotations, and uncertainties are distinguishable in the browser. |
| `VG-02` Choose hypothesis | A provisional hypothesis, including insufficient evidence, can be selected without scoring. |
| `VG-03` Compare evidence | The player selects the Rune of Comparison, sees its limits, inspects claims, and selects evidence references. |
| `VG-04` Assess belief | Keep, revise, qualify, and withhold are supported without answer-specific progression; `RS-01`–`RS-05` cover the state paths. |
| `VG-05` Optional reflection | Saving, skipping, and failed saves have truthful visible outcomes; skipping requires no reflection. |
| `VG-06` TELE-TREE growth | The separate Scenario Reflection pathway enforces the root, saved reflection, and Hall Pattern prerequisites, and avoids duplicate growth. Basin review alone does not grow the branch. |
| `VG-07` Save | An explicit record-only save changes only the existing learning record; other checkpoint and progression state remain unchanged. |
| `VG-08` Reload | A saved learning record and eligible branch survive reload; transient Basin choices reset. |

Record the specific assertions or observed checks for every gate and every
acceptance criterion. Promotion requires a passing unit suite, build, focused
browser tests and full local health run, with each browser command passing
twice and documentation reconciled. The current runs are listed above; do not
infer coverage of an unasserted outcome from a passing command.

## Deferred gameplay telemetry integration seam

No gameplay process telemetry is currently wired. The existing
`processTelemetry.ts` recorder is opt-in, memory-only, and local; its
`snapshot()` exposes action-only records to a caller, and `close()` clears
them. The current tests manually supply events and therefore do not verify
real UI instrumentation.

The candidate action origin is the Basin review component's successful user
transitions: begin, hypothesis selection, comparison, claim inspection and
selection, assessment, reflection save/skip, and review completion. A
successful reflection save is known only after the existing callback returns
success. Any later Hall Pattern marker belongs to the separate Hall flow, not
the Basin reducer. Exact event meanings, duplicate handling, and how an opted-in
player or tester observes a session snapshot remain design decisions.

Future wiring must require explicit opt-in, create no network or checkpoint
storage, omit hypotheses, conclusions, reflection text, and judgment, and
discard the run ID and buffered events at session end. Telemetry must not
change quest, XP, Hall, TELE-TREE, or save behavior; failures must be surfaced
without blocking gameplay. Test actual player actions with opt-in on and off,
the allowlisted output, cleanup, no transport, and identical progression and
checkpoint outcomes. Do not claim gameplay telemetry verified until those
integration tests pass.

## Checkpoint preparation

The current branch is `feature/shadow-wall`; its worktree contains pre-existing
modified and untracked work. The proposed checkpoint branch is
`checkpoint/verified-scenario-reflection-v1`. No files have been staged and
no branch or commit has been created as part of this preparation.

Candidate review groups, not an approved staging list:

Paths in the table are relative to `frontend/cave-ui` unless prefixed with
`docs-new/`, which is relative to the repository root. Consumers include
tests; browser journeys exercise UI rather than importing its component.

| Group and file | Role / imports | Imported or exercised by | Shared? / checkpoint candidate |
|---|---|---|---|
| A: `src/components/BasinEvidenceReview.tsx` and CSS | Review UI; imports React, reducer, fixture contracts, and CSS. | `ScenarioRoom`; Basin and health browser journeys. | Basin-specific; candidate with its dependencies. |
| A: `src/scenario/basinEvidenceReview.ts` | Transient reducer; imports the shared scenario fixture. | Basin UI, Basin unit tests, standalone recorder tests. | Basin-specific; candidate with fixture. |
| A: `src/tests/basinEvidenceReview.test.ts` | RS state tests; imports the Basin reducer. | Node unit runner. | Basin-specific; candidate. |
| A: `e2e/basin-evidence-review.spec.ts` | Browser save, skip, and reload tests; imports Cave state, checkpoint, and quest helpers to seed a checkpoint. | Playwright. | Basin-focused but depends on shared Cave state; candidate with that state. |
| B: `src/components/ScenarioRoom.tsx` | Composes Basin UI and existing reflection; imports Scenario contracts and save-mode type. | `Cockpit`. | Shared Cave; integration candidate. |
| B: `src/scenario/scenarioContracts.ts` | Local event/CaveReturn fixtures and learning-record types. | Basin UI/reducer, Scenario Room, Cockpit, checkpoint, validation, and scenario tests. | Shared fixture, not Basin-only; integration candidate. |
| B: `src/scenario/scenarioLearning.ts` | Learning-record validation and save mode; imports contract type. | Cockpit, checkpoint, Scenario Room, and scenario tests. | Shared persistence; integration candidate. |
| B: `src/Cockpit.tsx` | Cave shell; imports Scenario Room, checkpoint, quest, Hall, and tree functions. | Cave entry and browser journeys. | Shared Cave with mixed hunks; review required. |
| B: `src/cave/phase1Checkpoint.ts` | Save/load and validation; imports Scenario contracts, learning parser, Cave, and quests. | Cockpit, checkpoint tests, Basin browser test. | Shared persistence; review required. |
| B: `src/cave/phase1Cave.ts` | Root, Hall, and Reflection Branch transitions. | Cockpit, checkpoint, branch tests, Basin browser test. | Shared progression; review required. |
| B: `src/components/HallOfEchoes.tsx` | Hall Pattern player interaction. | Cockpit and health browser journey. | Shared Hall; needed for the separate branch journey. |
| B: `src/quests/quests.yaml`, `src/components/QuestJournal.tsx` | Scenario/branch quests and visible status. | Quest catalog, Cockpit, health/browser tests. | Shared quest system; review changes and tests together. |
| B: `src/tests/phase1Checkpoint.test.ts`, `src/tests/questCatalog.test.ts`, `src/tests/teleTreeBranch.test.ts`, `src/tests/scenarioLearning.test.ts`, `src/tests/scenarioFixtureParity.test.ts` | Check persistence, quests, branch, learning records, and optional fixture parity. | Node unit runner. | Shared regression evidence; candidate with matching integration. |
| B: `e2e/health.spec.ts` | Full local Cave, Hall, Basin, separate reflection, and reload path. | Playwright health command. | Shared journey with mixed changes; review required. |
| B: `src/cave/WorldScene.js` | Pauses WebGL drawing while the world viewport is offscreen. | Cave viewport and the browser health and visibility checks. | Shared rendering change; candidate with the revised health test. |
| B: `src/scenario/caveReturnValidation.ts`, `src/tests/caveReturnValidation.test.ts` | Independent parser and tests; parser imports Scenario contract types. | Validator tests; not imported by Basin UI. | Separate optional checkpoint scope. |
| B: `src/scenario/processTelemetry.ts`, `src/tests/processTelemetry.test.ts` | Standalone recorder and tests; tests also import Basin reducer. | Recorder tests only, not gameplay. | Separate optional checkpoint scope. |
| C: `infocomp.html`, `src/InfoCompApp.tsx`, `src/infocomp/`, InfoComp components/tests | Separate InfoComp entry, labs, simulation modules, and tests. | InfoComp entry/build and its tests; no direct Basin import found. | Separate work; exclude unless explicitly approved. |
| C: `vite.config.ts` | Shared build config; modified inputs reference both Cave and the untracked InfoComp entry. | Vite build. | Shared build boundary; review required. |
| D: Basin brief, test plan, Learning Loop, Scenario Reflection, First Vertical Slice, frontend README | Design, verification, and integration notes. | Readers and documentation links. | Documentation candidates; include only for the approved scope. |
| D: `docs-new/README.md`, Hall design, InfoComp brief | Index and adjacent designs; docs index links both Scenario and InfoComp. | Documentation readers. | Mixed/adjacent docs; review links and hunks separately. |

The dependency chain is `Cockpit` → `ScenarioRoom` → `BasinEvidenceReview`
→ Basin reducer and local fixture. The reflection callback returns through
`Cockpit` to the existing checkpoint and learning-record code. Separate
Scenario Reflection actions use quest and Hall state to grow the TELE-TREE
branch. The checked Basin/Scenario imports do not reference InfoComp.

### Intended checkpoint boundary

The intended checkpoint is **Scenario Reflection v1 plus its shared Cave
integration and Basin verification evidence**:

- Include the local Scenario Reflection, checkpoint, quest, Hall Pattern, and
  TELE-TREE changes needed for the observed journey; the Basin UI, reducer,
  fixture, and tests required by the current health path; and the health-test
  fixes, including its completion-aware Shadow/Bird locator.
- Include the First Vertical Slice and Scenario Reflection notes, Basin
  reasoning tests, verification gates, and related evidence documentation.
  The Basin slice as a whole remains partially verified.
- Exclude gameplay telemetry wiring, InfoComp implementations and build entry,
  System-Building Lab work, and live Bridge or simulation integrations. The
  standalone recorder and CaveReturn parser are independent of gameplay
  wiring; both were explicitly selected for the isolated candidate below.
- Exclude unrelated changes, backups, and the nested `renzos-cave` directory
  unless separately approved. The Hall design is shared documentation; review
  its version-specific claims and selected links against the actual checkpoint.
- Exclude the newly copied hero GLBs: they are available assets, not part of
  the verified candidate or the existing 3D companion implementation.

This is a scope decision, not a validated staging manifest. Shared-file
hunks and all referenced files still need review. The original isolated
candidate failed its health gate; the later refreshed candidate results are
recorded above. Neither is an approved or staged checkpoint.

### Vite / InfoComp build boundary

The checked diff adds a multi-entry Vite build referencing both `index.html`
and the untracked `infocomp.html`; it does not change the existing `/api`
proxy. No direct Basin-to-InfoComp import was found. The intended checkpoint
excludes this InfoComp-specific Vite change and retains the base build
configuration; do not revert it in the current worktree. Including the
modified config without the untracked InfoComp entry can break the build.

The earlier recorded build included the InfoComp entry. The isolated candidate
below separately built with the base configuration. Keep the existing
InfoComp work untouched.

The refreshed isolated build reported a roughly 1,052.6 kB JavaScript chunk
(289.3 kB gzip), above Vite's 500 kB warning threshold. The separate GLB files
are larger but are not the JavaScript chunk named by this warning. The
working-tree multi-entry build has a different chunk layout and includes
InfoComp; its sizes are not isolated-candidate evidence. The warning is not a
failed build or a measured loading regression. Do not change chunking without
separate loading measurements and regression tests.

### Refreshed candidate evidence summary

| Evidence | Result | Boundary |
|---|---|---|
| Unit tests | 74/74 passed | Local fixture parity used a read-only Bridge checkout. |
| Production build | Passed | Base Vite configuration; existing large-chunk warning. |
| Basin browser journeys | 3/3 twice | Headless Chromium, one worker, local fixtures. |
| Cave health journey | 1/1 twice | Existing path uses accessible controls and later hides the world. |
| Offscreen drawing check | 1/1 twice | Checks draw calls stop and resume; not a visual-quality assessment. |

The refreshed source candidate contains the 31 paths listed below plus
`frontend/cave-ui/src/cave/WorldScene.js`. Shared Cave diffs include checkpoint
version migration, Hall Pattern, quest and Reflection Branch wiring; these are
dependencies of the tested journey rather than isolated Basin-only changes.
The source tree reused installed dependencies and is not a clean install.
Remaining acceptance criteria and final shared-file/path approval are still
open. The later documentation-status review is recorded below. No files are
staged.

### Shared-file scope review

The following describes the reviewed diffs, not approval to stage them:

| Files | Scope and approval consideration |
|---|---|
| `src/Cockpit.tsx` | Scenario Room, record-only save, Hall Pattern, and Reflection Branch integration. Existing simulation-feed UI is separate; no process telemetry recorder wiring was added in this diff. |
| `src/cave/phase1Checkpoint.ts`, `src/cave/phase1Cave.ts` | Checkpoint v4 migration and Reflection Branch prerequisites and provenance. The existing first-root growth function is unchanged. |
| `src/components/HallOfEchoes.tsx`, `src/components/QuestJournal.tsx`, `src/quests/quests.yaml` | Pattern interaction, prerequisite display, and two scenario/branch quests used by the health journey. |
| `src/cave/WorldScene.js` | Offscreen rendering change and observer cleanup; no temporary frame cap or pixel-ratio override. |
| `e2e/health.spec.ts` | Extended Hall, Basin, reflection, reload, and viewport coverage. It also increases the overall timeout, uses bounded Shadow Wall interaction loops, and hides the world during later steps; approve these limitations explicitly. |
| `src/tests/phase1Checkpoint.test.ts`, `src/tests/questCatalog.test.ts` | Checkpoint migration, record-only save, branch integrity, and quest progression tests. |
| `docs-new/docs/FirstVerticalSlice.md`, `frontend/cave-ui/README.md` | Shared journey documentation. The former's verification note was reconciled after the refreshed candidate run; that documentation-only edit was not part of the tested candidate copy. |

Final approval must still cover every candidate path, its documentation links,
and any remaining acceptance gates. The reviewed scope does not authorize
staging or a commit.

On 2026-12-04 the 32 candidate paths were compared with the working tree:
30 matched byte-for-byte; `FirstVerticalSlice.md` and this test plan differed
because of later documentation-only reconciliation. A check of 19 parsed
relative links in the seven candidate Markdown files found their targets in the
candidate tree; it is not an exhaustive Markdown audit. The First Vertical
Slice also contained a machine-specific absolute link to a local `Trog.blend`
source outside the candidate. The index remained empty.

The machine-specific link was subsequently replaced with a plain description
of the external source; the model itself was not changed or added. This
documentation-only correction has not been copied into the tested candidate.

The previous inventory review found documentation needing reconciliation
before approval: the Basin build brief and Scenario Reflection note described
the original candidate's health repeatability as unresolved without mentioning
the subsequent refreshed-candidate passes. The excluded Hall design retained
in the candidate baseline says Pattern is design-only and describes checkpoint
v3, while the tested candidate implements Pattern and checkpoint v4. Its
working-tree edits also retained a v3 statement. The subsequent changes and
remaining scope decision are recorded below. These were documentation issues,
not new browser-test failures; no checkpoint was staged or committed.

### Revised 32-path review

The chronology was reconciled in the Scenario Reflection note, Basin brief,
and Learning Loop. The working-tree Hall design now describes Pattern as
implemented and the checkpoint as v4, while retaining the acceptance plan.
First Vertical Slice already records the refreshed run and its limitations.
The Hall design is still excluded: the 32-path candidate retains the stale
base version, so a separate scope decision is needed before a checkpoint can
contain the corrected Hall document. Do not silently add the full working-tree
Hall diff or treat its exclusion as resolving the candidate inconsistency.

Historical timeout note: an earlier Shadow Wall locator expected `Shadow`
after completion changed the target to `Bird`; the test now accepts either
and checks chamber completion, without directly asserting that transition.
Later isolated runs timed out at other controls, with observed frame-dispatch
stalls of unknown cause. The refreshed candidate passed the bounded journeys
twice after the offscreen-rendering change; those passes do not establish the
cause of the earlier stalls or erase their recorded history.

The exact paths remain the 31 overlays below plus `WorldScene.js`. Their
classification for review is:

| Class | Exact paths | Count |
|---|---|---:|
| Documentation | `docs-new/docs/FirstVerticalSlice.md`; `docs-new/vertical-slices/basin-evidence-adventure-v1-build-brief.md`; `docs-new/vertical-slices/basin-evidence-adventure-v1-test-plan.md`; `docs-new/vertical-slices/cave-return-validation-v1.md`; `docs-new/vertical-slices/learning-loop-v1.md`; `docs-new/vertical-slices/scenario-reflection-v1.md`; `frontend/cave-ui/README.md` | 7 |
| Scenario/Basin implementation | `frontend/cave-ui/src/components/BasinEvidenceReview.css`; `frontend/cave-ui/src/components/BasinEvidenceReview.tsx`; `frontend/cave-ui/src/components/ScenarioRoom.tsx`; `frontend/cave-ui/src/scenario/basinEvidenceReview.ts`; `frontend/cave-ui/src/scenario/scenarioContracts.ts`; `frontend/cave-ui/src/scenario/scenarioLearning.ts` | 6 |
| Shared Cave integration | `frontend/cave-ui/src/Cockpit.tsx`; `frontend/cave-ui/src/cave/WorldScene.js`; `frontend/cave-ui/src/cave/phase1Cave.ts`; `frontend/cave-ui/src/cave/phase1Checkpoint.ts`; `frontend/cave-ui/src/components/HallOfEchoes.tsx`; `frontend/cave-ui/src/components/QuestJournal.tsx`; `frontend/cave-ui/src/quests/quests.yaml` | 7 |
| Standalone components, not gameplay wiring | `frontend/cave-ui/src/scenario/caveReturnValidation.ts`; `frontend/cave-ui/src/scenario/processTelemetry.ts` | 2 |
| Browser and unit tests | `frontend/cave-ui/e2e/basin-evidence-review.spec.ts`; `frontend/cave-ui/e2e/health.spec.ts`; `frontend/cave-ui/src/tests/basinEvidenceReview.test.ts`; `frontend/cave-ui/src/tests/caveReturnValidation.test.ts`; `frontend/cave-ui/src/tests/phase1Checkpoint.test.ts`; `frontend/cave-ui/src/tests/processTelemetry.test.ts`; `frontend/cave-ui/src/tests/questCatalog.test.ts`; `frontend/cave-ui/src/tests/scenarioFixtureParity.test.ts`; `frontend/cave-ui/src/tests/scenarioLearning.test.ts`; `frontend/cave-ui/src/tests/teleTreeBranch.test.ts` | 10 |

On re-comparison, 27 of these paths matched the tested candidate byte-for-byte.
The five differences were documentation only: First Vertical Slice, Basin
brief, this test plan, Learning Loop, and Scenario Reflection. The Hall design
is a sixth documentation edit in the working tree, but is not one of the 32.
The index remained empty. InfoComp, its Vite entry, hero assets, gameplay
telemetry wiring, nested repository work, and unrelated backups remain excluded.
This is a review inventory, not approval to stage or commit.

### Final documentation-status review

| Candidate documentation delta | Reconciled status |
|---|---|
| `docs-new/docs/FirstVerticalSlice.md` | The observed local health path is verified; full slice acceptance and 3D-only traversal are not. |
| `docs-new/vertical-slices/basin-evidence-adventure-v1-build-brief.md` | Basin is implemented and partially verified; the refreshed candidate's bounded passes do not close every acceptance criterion. |
| `docs-new/vertical-slices/basin-evidence-adventure-v1-test-plan.md` | Records historical failures, subsequent passes, limitations, and the still-open acceptance gates. |
| `docs-new/vertical-slices/learning-loop-v1.md` | The Basin foundation is implemented; the broader learning-loop design remains proposed. |
| `docs-new/vertical-slices/scenario-reflection-v1.md` | The local fixture-based reflection path is verified; live handoff remains proposed and the standalone validator is separately implemented. |

The excluded Hall design's base version remains stale in this 32-path candidate.
That documentation mismatch does not change the tested runtime behavior, but
it does affect documentation accuracy. The working-tree correction is outside
the candidate. The requested boundary keeps Hall design excluded, with its
baseline correction deferred; this does not approve the checkpoint.

### Draft checkpoint approval criteria

- Review and explicitly approve the exact 32 classified paths and shared-file
  changes, including the independent validator and recorder.
- Review the five documentation deltas and acknowledge that they postdate the
  tested snapshot; no runtime path differs from that snapshot.
- Keep the stale Hall design excluded as requested; do not silently include
  its working-tree changes or represent its base text as current.
- Preserve the evidence and its limits: source isolation reused dependencies,
  local health uses accessible controls and later hides the world, and the
  original frame-stall cause is unknown. The large-chunk warning remains an
  unmeasured performance investigation.
- Keep InfoComp, its Vite entry, gameplay telemetry wiring, hero GLBs, unrelated
  backups, nested repository work, and live integrations outside the checkpoint.
- Confirm the index is empty before any staging. The worktree intentionally
  contains unrelated changes, so it need not be clean; inspect tracked and
  untracked status and, after approval, the exact staged paths and diff before
  any commit. This checklist is not itself approval, and Basin's remaining
  acceptance criteria stay open.

**Approval log:** On 2026-12-05, the user approved the reviewed 32-path
checkpoint boundary. Twenty-seven paths match the refreshed source-isolated
candidate; the other five are documentation-only updates made after testing.
The Hall design is excluded, and its stale baseline remains a documented
limitation. The named local paths passed subject to the health, dependency, and
acceptance limitations above. Approval does not claim that Basin acceptance is
complete.

### Backup and ledger sync review

| Item | Comparison / restore source |
|---|---|
| Four reconciled documents other than this plan | SHA-256 matched the corresponding entries in `five-doc-status-review-20261204.zip`. |
| This plan before the sync note | SHA-256 matched `basin-ledger-approval-draft-20261204.md`; restore the later `basin-ledger-final-sync-20261204.md` after the ZIP and earlier ledger copies. |
| Candidate inventory | All 32 paths were present; 27 matched the tested snapshot, and the five differences were Markdown documentation only. |
| Evidence and history | This plan retains the refreshed evidence table, the Shadow/Bird locator correction, and the separate unexplained frame stalls. |
| Scope | Hall design, InfoComp and its Vite entry, gameplay telemetry wiring, hero GLBs, nested repository work, and unrelated backups remain outside the candidate. The safety backup itself also contains excluded work. |
| Git | The index was empty at review; the working tree contains intentional modified and untracked work. |

**Sign-off state:** Approved by the user for the exact 32-path boundary.
Those paths are staged for final diff inspection; commit remains pending. The
source-isolated tests and limitations above remain the evidence; this
documentation sync is not a new test run.

### Isolated candidate and observed results

On 2026-12-04, a temporary candidate was assembled from base commit
`46c11c75ca2a6721baa6a5855c581e316bc05eb4` and these 31 whole-file
overlays, relative to the repository root:

```text
docs-new/docs/FirstVerticalSlice.md
docs-new/vertical-slices/basin-evidence-adventure-v1-build-brief.md
docs-new/vertical-slices/basin-evidence-adventure-v1-test-plan.md
docs-new/vertical-slices/cave-return-validation-v1.md
docs-new/vertical-slices/learning-loop-v1.md
docs-new/vertical-slices/scenario-reflection-v1.md
frontend/cave-ui/README.md
frontend/cave-ui/e2e/basin-evidence-review.spec.ts
frontend/cave-ui/e2e/health.spec.ts
frontend/cave-ui/src/Cockpit.tsx
frontend/cave-ui/src/cave/phase1Cave.ts
frontend/cave-ui/src/cave/phase1Checkpoint.ts
frontend/cave-ui/src/components/BasinEvidenceReview.css
frontend/cave-ui/src/components/BasinEvidenceReview.tsx
frontend/cave-ui/src/components/HallOfEchoes.tsx
frontend/cave-ui/src/components/QuestJournal.tsx
frontend/cave-ui/src/components/ScenarioRoom.tsx
frontend/cave-ui/src/quests/quests.yaml
frontend/cave-ui/src/scenario/basinEvidenceReview.ts
frontend/cave-ui/src/scenario/caveReturnValidation.ts
frontend/cave-ui/src/scenario/processTelemetry.ts
frontend/cave-ui/src/scenario/scenarioContracts.ts
frontend/cave-ui/src/scenario/scenarioLearning.ts
frontend/cave-ui/src/tests/basinEvidenceReview.test.ts
frontend/cave-ui/src/tests/caveReturnValidation.test.ts
frontend/cave-ui/src/tests/phase1Checkpoint.test.ts
frontend/cave-ui/src/tests/processTelemetry.test.ts
frontend/cave-ui/src/tests/questCatalog.test.ts
frontend/cave-ui/src/tests/scenarioFixtureParity.test.ts
frontend/cave-ui/src/tests/scenarioLearning.test.ts
frontend/cave-ui/src/tests/teleTreeBranch.test.ts
```

The candidate used the base Vite configuration and excluded the untracked
InfoComp entry and implementation. It reused the existing installed
`node_modules` through a local junction; this was source-tree isolation, not
a clean dependency installation. A local Bridge checkout was supplied only for
the optional fixture-parity test.

- Unit suite: **74 passed**, including fixture parity when its checkout was
  supplied. Without that checkout, 73 passed and parity was skipped.
- Production build: **passed**, with the Vite large-chunk warning.
- Focused Basin browser tests: **3/3 passed twice**.
- Full `npm run test:health`: **failed three consecutive attempts**. Two
  timed out waiting for the `Read Ancient Tablet` button to become stable;
  the third timed out during the `Awaken TELE-TREE` click. The UI snapshot
  showed the tablet button and prior progression, but does not establish a
  root cause. The earlier dirty-worktree health passes remain historical
  evidence, not proof that this isolated health gate is repeatable.
- In an additional instrumented failing run, the tablet button's sampled
  bounding box and scroll position remained constant, its center hit the
  button, no document animations were reported, and the page stayed visible
  and focused. The canvas context reported no loss. After an initial sample,
  45 successive half-second samples observed no `requestAnimationFrame`
  callbacks, although timers continued. A separate instrumented run passed.
  These observations narrow the investigation but do not establish why frame
  delivery stalled or prove that application progression is broken.
- A later diagnostic compared normal rendering with rendering stopped after ten
  frames. Both variants added a three-second tablet observation delay and used
  one Playwright worker. Two paused-render trials completed with zero stalled
  frame samples (0/7 and 0/6). Two normal-render trials observed 42/44 and
  68/84 samples without a frame; one completed and one timed out at the tablet.
  The second normal trial also recorded bursts of long main-thread tasks; the
  first recorded one 143 ms task during observation. The different observation
  durations, instrumentation, and small sample do not prove causation or
  identify a specific callback, GPU, or compositor fault. These synthetic runs
  are not health-gate passes.
- After restoring and verifying both diagnostic files against their original
  candidate versions, two uninstrumented full-health runs both timed out waiting
  for `Read Ancient Tablet` to become stable. That candidate's health gate
  remained open; see the later refreshed-candidate results above.
- A subsequent timing probe around the scene's update and render calls captured
  a roughly 21-second frame-dispatch gap with timers continuing. During that
  observation the long-task observer reported only 171 ms and 87 ms tasks; the
  maximum completed scene-update and render call timings recorded by the probe
  were about 3.4 ms and 106 ms respectively. This does not account for work on
  other threads or prove why frames were not dispatched.
- As a separate diagnostic, scene rendering remained enabled but shadows were
  disabled, with the same three-second observation delay. Both trials still
  observed frame stalls; one recorded 56 consecutive half-second samples with
  no frame before delivery resumed. Both journeys completed, but these modified
  runs are not health-gate passes and do not justify disabling shadows.
- A local Chromium trace of normal rendering captured 39 consecutive zero-frame
  samples spanning 19 seconds. Timers continued, and the trace recorded no
  `FireAnimationFrame` events during that window (it recorded 22 elsewhere).
  Renderer-main top-level tasks in the window totaled about 2.5 seconds, with a
  maximum of 38.8 ms. The traced journey completed after frames resumed, but
  instrumentation and the observation delay make it diagnostic, not a health
  pass. The selected trace categories did not capture `BeginFrame` or
  `DrawFrame` events, so the trace does not establish a compositor or GPU cause.
- Trace metadata reports zero buffer overwrites, discarded chunks, sequence
  packet loss, and writer packet loss in both recorded buffers. Two animation
  frame requests just before the sampled gap were each matched to callbacks
  roughly 20.27 seconds later; another request during the gap fired about
  17.17 seconds later. This strengthens the observed dispatch-delay finding
  without proving its cause or excluding all trace omissions. The trace has
  probe start/stop and interval markers, but no separate marker for the tablet
  click, and it was captured in a different run from the 42/44 and 68/84
  comparisons. It cannot locate the exact tablet transition in those runs.
- The optional Hub upstream refused connections during browser runs and is
  excluded from the local health gate.

The original candidate contained the documentation versions copied before
these results were recorded; subsequent documentation-only edits are not part
of that tested snapshot. No index, branch, or commit was created for it. The
later refreshed candidate and its repeated health passes are recorded above;
the original frame-stall cause remains unknown.

### Dependency review checklist

- [x] Inventory branch, worktree, and staging area; the index was empty at
      review time. `git diff --stat` does not count untracked files.
- [x] Trace Basin imports and the separate record-only and branch-growth
      paths; distinguish standalone validator and recorder from UI wiring.
- [x] Identify the InfoComp Vite input and shared documentation overlap.
- [x] Define the intended Scenario Reflection, shared Cave, and Basin evidence
      boundary; select the standalone validator and recorder for the candidate.
- [ ] Review each selected shared-file hunk, its dependencies, and any
      documentation links; do not assume entire modified files belong together.
- [x] Specify the baseline Vite configuration for the proposed tree and
      exclude the InfoComp entry from this checkpoint.
- [x] Repeat the bounded health gate on the refreshed source-isolated candidate;
      both health journeys passed. The original stall's cause remains unknown.
- [ ] Inspect the final staged diff and excluded untracked files before
      committing; create the checkpoint branch only after scope is approved.

No staging, branch creation, or commit is authorized by this checklist alone.
Do not stage the entire dirty worktree.

## Repeatable Basin verification checklist

This is a checklist for a future repeat, not a claim that the recorded
refreshed-candidate runs above were not performed. Run from `frontend\cave-ui`
with a local Vite server available at the URL in
`playwright.config.ts`. Start it separately with
`npm run dev -- --host 127.0.0.1`; confirm it responds before running browser
tests. Use a fresh browser context for each Playwright run.

- [ ] `npm run test:unit` passes, including `RS-01`–`RS-05`, checkpoint,
      branch, and standalone recorder tests.
- [ ] `npm run build` passes; record warnings.
- [ ] Run `npx playwright test basin-evidence-review.spec.ts --workers=1` twice and
      record both results. Check fixture, hypothesis, comparison, assessment,
      reflection save and failure, leave/skip, unchanged checkpoint, and reload.
- [ ] Run `npm run test:health` twice and record both results. This tests the
      separate Scenario Reflection pathway and branch update/reload as well as
      the Basin path; Basin alone does not grow the branch.
- [ ] Review the `AC-01`–`AC-14` proof requirements individually, including
      network observations and progression/checkpoint boundaries. Record gaps
      rather than treating passing commands as proof of unasserted behavior.
- [ ] Record optional Hub failures separately. Gameplay process telemetry is
      not wired; passing recorder tests do not verify gameplay instrumentation.
- [ ] Reconcile the build brief, learning-loop design, and this plan with
      command results and scope. Promote the whole slice only after every
      required acceptance proof and both repeatability runs pass.

The RS-01 fixture uses the unverified upstream-diversion rumor, not sabotage:
the existing fixture does not establish sabotage or a cause.

## Existing coverage versus new work

The Cave suite covers fixture parity when the sibling Bridge checkout is
available, ScenarioLearningRecord validation, checkpoint restoration, branch
prerequisites, and branch replay safety. The focused Basin tests now cover the
hypothesis, Rune of Comparison, evidence selection, belief revision, optional
reflection, and no-progression save boundary. The broader local Cave health
path now reaches the feature and passes twice within the scope noted above.
