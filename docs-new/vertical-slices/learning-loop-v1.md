# Learning Loop v1: The First Shadow Experiment

**Status:** Basin Evidence Review foundation implemented; broader learning-loop design remains proposed  
**Owner subsystem:** Cave learning experience  
**Scope:** One fixture-only evidence experiment in the existing Shadow Wall

## North star

Renzos-Cave teaches a way of thinking, not a sequence of subject rooms. The
player investigates a shadow, tests an explanation against evidence, and
decides what they know and what remains uncertain.

> Encounter a shadow -> form a hypothesis -> choose a tool -> run a safe
> experiment -> compare evidence -> revise a belief -> reflect -> grow the
> TELE-TREE.

Physics, mathematics, cybersecurity, AI/ML, and mythic runes are lenses and
tools for this process, not disconnected curricula. Plato's Cave is a
self-exploration metaphor; the game does not claim to read or diagnose the
player's mind.

**The Cave rewards learning, not correctness.** A player can keep, qualify, or
revise a hypothesis; progress is not a verdict on the player's beliefs.

## Implemented subset and boundaries

Basin Evidence Review v1 implements choosing a provisional hypothesis,
activating the Rune of Comparison, inspecting local fixture evidence,
keeping/revising/qualifying/withholding judgment, and optionally saving a
reflection without advancing progression. Its state is transient; checkpoint
v4 is unchanged.

The broader design below is not all implemented. Freeform hypotheses,
variable-controlled simulation, additional runes, process telemetry, and
automatic TELE-TREE growth remain out of scope. The current slice uses only
the local Basin fixture and illustrative outcomes.

### Basin Evidence Review v1 view state

The review is a transient local view over the Basin fixture. Its phase selects
the view being shown; active review state is not a checkpoint payload.

| Phase | View | Main transition |
|---|---|---|
| `briefing` | Fixture summary and optional source preview | Begin or leave for later |
| `hypothesis` | Provisional working-hypothesis choices | Choose one, then continue |
| `tool` | Rune of Comparison explanation | Open the local comparison |
| `evidence` | Illustrative CaveReturn outcomes, source claims, and uncertainties | Inspect and select evidence references |
| `assessment` | Starting hypothesis beside selected evidence | Keep, revise, qualify, or withhold |
| `reflection` | Current assessment and optional reflection input | Save reflection only or skip |
| `complete` | Neutral completion summary | Start another review |
| `skipped` | Explicitly incomplete state | Restart without a completion record |

The view state contains its phase, starting and final hypothesis, assessment,
inspected claim IDs, selected evidence claim IDs, reflection text, and whether
the existing local reflection save succeeded. The view may separately hold
unsaved assessment-form selections and visible errors. Those are transient UI
state, not learning or progression records.

The investigation trail shows the current and visited phases without a score.
During evidence review, a notebook displays the selected claim references;
adding or removing a reference updates that view. Both are derived from the
transient review state and do not add telemetry or checkpoint data.

The implemented `BasinEvidenceReviewState` shape is:

```text
phase: briefing | hypothesis | tool | evidence | assessment |
       reflection | complete | skipped
startingHypothesis, finalHypothesis: BasinHypothesisId | null
assessment: keep | revise | qualify | withhold | null
inspectedClaimIds, selectedEvidenceClaimIds: string[]
reflection: string
reflectionSaved: boolean
```

The hypothesis IDs are `planned-maintenance`, `hardware-failure`,
`communications-loss`, `upstream-diversion`, and `insufficient-evidence`.
The phase represents progress through the comparison tool; there is no
separately persisted tool selection. `withhold` sets the final hypothesis to
`insufficient-evidence`; `revise` requires a different hypothesis.

Only an explicit reflection save calls the existing record-only save path.
That path stores the reflection under the existing Cave checkpoint contract;
it does not persist the active review phase, claim selections, or hypothesis
choices, and does not change XP, quests, Hall state, TELE-TREE growth, or
checkpoint schema. A failed save remains visible and does not advance the
review. Skipping either the investigation or reflection is a normal, unscored
path and must not be presented as a completed saved review.

The existing checkpoint v4 `scenarioLearningRecord`, when explicitly saved,
uses `ScenarioLearningRecord` schema `1.0.0`:

```text
schemaVersion: "1.0.0"
eventId: string
questId: string
selectedClaimId: string
promptId: string
savedAt: string
reflection: string
```

For the Basin record-only save, the player must inspect the unverified
diversion claim; that claim is the linked `selectedClaimId`, not a persisted
copy of the review's selected-evidence list. A reflection must be nonempty
and at most 2,000 characters. The existing record is validated and restored
on reload; unsaved review state resets. The separate Scenario Reflection
progression path still governs quest completion and branch growth.

## Player promise: Knowledge is power

The Cave presents a mystery, not a lecture. Its invitation is:

> Two signal lanterns have fallen silent. A maintenance note came first. A
> rumor blames an upstream diversion, but the water has not been shown to
> change. What will you test, Agent?

The player gains power by learning how to inspect sources, separate
observation from inference, and choose a proportionate next action. Wisdom is
knowing the limits of that power: a confident story is not proof, and
uncertainty can be the most honest conclusion.

The runes make methods feel like tools the hero discovers. For this first
slice, the Rune of Comparison is active; Observation, Pattern, and Memory are
future lenses, not additional implemented features. Feedback should feel like
the Cave revealing another layer of the mystery, never like a school quiz
marking the player's worldview wrong.

## Learning loop

| Step | Player action | Design requirement |
|---|---|---|
| Encounter a shadow | Notice an ambiguous event or claim. | Present a specific, observable question; distinguish the claim from established fact. |
| Form a hypothesis | Choose or write a possible explanation. | Allow "I don't know" and multiple plausible explanations. Do not score a belief as a personality trait. |
| Choose a tool | Select a way to observe or test. | Explain what the tool can measure and what it cannot establish. |
| Run a safe experiment | Change one variable in a fictional simulation. | Make the setup deterministic, reversible, and isolated from real systems or targets. |
| Compare evidence | Review observations alongside the original hypothesis. | Label observations separately from interpretations; make uncertainty visible. |
| Revise a belief | Keep, revise, or withhold judgment. | Reward evidence-aware reasoning, not agreement with a preferred worldview. |
| Reflect | Optionally describe what changed in the player's thinking. | Reflection is voluntary and private; skipping it does not block the experiment. |
| Grow the TELE-TREE | Connect evidence to a durable lesson or possible application. | This is a design metaphor in this spec, not authorization to change existing progression or saves. |

### Knowledge and wisdom in the TELE-TREE

This is a proposed player-facing metaphor, not a new state schema:

- **Roots - Evidence:** observations and their sources.
- **Trunk - Knowledge:** extracted patterns and structured understanding.
- **Branches - Possibilities:** alternative hypotheses and possible futures.
- **Fruit - Wisdom:** judgment about when a pattern applies, where it may
  fail, and when more evidence is needed.

Knowledge is knowing a pattern. Wisdom is judging when that pattern applies.
Existing root growth, Hall progression, Reflection Branch prerequisites, XP,
and checkpoint behavior remain unchanged by this proposal.

## First experiment: Basin Resilience - The Missing Reports

### Fixture-grounded scenario

Use the existing fictional `evt-basin-resilience-01` ScenarioEvent and its
matching CaveReturn fixture. Two fictional telemetry stations missed reporting
windows; a source note claims a maintenance notice was published before the
reporting gap; an unverified rumor attributes it to an upstream diversion.
The maintenance sequence is not an independently established timeline: the
raw source payload and a verifiable gap timestamp are absent. The fixture
explicitly says the reporting gap does not establish a change in water
availability.

| Fixture claim | Category and confidence | Source / limit |
|---|---|---|
| Two fictional stations missed scheduled reporting windows | `reported_observation`, 0.90 | North Basin bulletin and Valley Cooperative note |
| A source note reports that a maintenance notice was published before the reporting gap | `reported_observation`, 0.70 | Valley Cooperative note; raw payload and verifiable gap timestamp absent, so sequence is unconfirmed |
| An upstream diversion caused the gap | `unverified_claim`, 0.20 | North Basin bulletin; rumor is not proof |
| A reporting gap alone does not establish a water-availability change | `analysis`, 0.95 | Both fictional sources |

These confidence values are fixture annotations, not calibrated probabilities.
The source files are Bridge
`bridge/fixtures/scenario_event.fictional.json` and
`bridge/fixtures/cave_return.fictional.json`, plus the Cave's local mirror in
`frontend/cave-ui/src/scenario/scenarioContracts.ts`.

The shared draft called this "The Three-Day Basin Lag" and described a
three-day delivery interruption, sabotage, and confidence values not present
in the checked-in fixture. Do not present those details as fixture facts.
Retain that alternate framing as an unverified idea unless a separate,
intentional fixture change is approved.

### Fixture reconciliation plan

| Artifact | Current role | Reconciliation rule |
|---|---|---|
| Bridge ScenarioEvent schema and fictional JSON fixture | Contract and canonical fixture for this event. | Compare event ID, claims, categories, confidence values, source IDs, uncertainties, and safety flags against the Cave mirror. |
| Cave `scenarioEventFixture` mirror | Local input used by the current Cave UI. | Keep Cave tests self-contained. Run cross-repository parity as an optional Hub/workspace audit when both repositories are available; do not make a Cave build depend on a Bridge checkout. |
| CaveReturn schema and fictional JSON fixture | Illustrative returned outcomes for the matching event; not evidence about the real world or the cause of the reporting gap. | Keep every outcome labeled illustrative. Do not treat it as a live module result or an independent source. |
| "Three-Day Basin Lag" transmission | Alternate narrative draft whose details conflict with the current fixture. | Preserve it as an unverified concept. If selected later, create a separately named/versioned fictional event and fixture with its own sources and tests; do not rewrite this event to fit the prose. |

Implementation must use the Bridge fixture and Cave mirror as they currently
exist. External CaveReturn JSON validation remains out of scope until the
separate CaveReturn Validation slice is implemented.

### Player question and learning objective

**What can we conclude from the missing reports, and what remains uncertain?**

By the end, the player can distinguish the observed reporting gap from an
inference about its cause, cross-check claims against their sources, and
support a qualified or withheld conclusion with evidence references. The
player may revise a hypothesis without penalty.

### Player-facing flow

| Screen | Content and action | Transition |
|---|---|---|
| 1. Shadow encounter | Introduce the fictional basin, the two missed reports, the source's maintenance-sequence claim, the unverified diversion rumor, and the open uncertainties. Label source-provided confidence as a fixture indicator, not a calibrated probability. | Continue to hypothesis; allow opening source notes. |
| 2. Working hypothesis | Offer planned maintenance, hardware failure, communications loss, upstream diversion, and insufficient evidence. The choice is provisional, ungraded, and does not affect XP. | Continue to tool selection; allow revising the hypothesis later. |
| 3. Choose a tool | For this first slice, offer one active lens: **Rune of Comparison / Evidence Cross-Check**. Explain that it compares claim categories, confidence notes, source references, and uncertainties. Other runes can remain future concepts. | Run the local fixture comparison. |
| 4. Safe experiment result | Present the existing CaveReturn outcomes as **illustrative fixture results**, not live module execution or independent evidence about the cause. Show each outcome's status, indicator rationale, evidence sources, and uncertainty notes. | Continue to evidence review. |
| 5. Evidence review | Let the player select relevant claim and source references. Show observations that support a reporting gap and the limits on conclusions about cause or water availability. | Continue when the player has selected evidence or chooses "not enough evidence." |
| 6. Revise assessment | Show the initial hypothesis beside the selected evidence and ask the player to keep, revise, qualify, or withhold judgment. Do not mark the player's belief "correct" or "incorrect." | Continue to optional reflection. |
| 7. Optional reflection | Ask what evidence shaped the player's view and what remains uncertain. State that reflection is optional, never scored, and not used to infer or diagnose anything about the player. The player can skip; saving uses the existing Cave-owned learning record. | Saved record or skip proceeds to the existing Cave flow; save errors are visible and do not advance progression. |
| 8. Hall and TELE-TREE | The Hall Pattern and existing root/reflection/pattern prerequisites remain authoritative. The experiment itself does not award XP or grow a branch. | Existing Cave progression decides whether branch growth is available. |

No live Bridge or simulation call occurs. The CaveReturn fixture is authored,
deterministic, and illustrative; its outputs are not proof that any cause is
true. The first implementation should use the existing local fixture only;
external CaveReturn parsing/import remains a separate proposed slice.

The current `ScenarioRoom.tsx` remains the existing verified implementation:
it checks claim classification, displays illustrative outcomes, saves a
local reflection, and gates branch growth. This spec proposes a richer
experiment flow; it does not change that implementation or make reflection a
prerequisite for reviewing the fixture. The existing Reflection Branch still
requires its saved-reflection, root, and Hall Pattern prerequisites.

### Proposed session-state shape

This conceptual state is for UI flow design only; it is not a TypeScript
interface, checkpoint format, or implemented schema.

```text
ShadowExperimentSession
  eventId: "evt-basin-resilience-01"
  step: encounter | hypothesis | tool | result | evidence | revision | reflection
  initialHypothesis:
    planned-maintenance | hardware-failure | communications-loss |
    upstream-diversion | insufficient-evidence | null
  selectedTool: evidence-cross-check | null
  evidenceRefs: Array<{ kind: claim | source, id: string }>
  assessment: keep | revise | qualify | insufficient | null
  revisedHypothesis: hypothesis-id | null
  reflectionDraft: string                 # transient, private UI state
  persistedRecord: existing-learning-record | null
```

Claim and source IDs must resolve against the selected fixture. Keep the
working hypothesis, tool, evidence selections, and unsaved reflection in
transient UI state. The existing persisted `ScenarioLearningRecord` contains
the selected unverified claim and saved reflection; it does not currently
persist this proposed session state or `evidence_refs[]`.

Do not silently expand the current v4 checkpoint. If product design later
requires restoring a partially completed experiment after reload, propose a
separate checkpoint schema change with migration, invalid-data, and replay
tests before implementing it.

### Acceptance criteria

- The screen distinguishes the two reported observations, the unverified
  diversion rumor, the analysis claim, and the open uncertainties.
- The player can inspect the referenced fictional sources and understand that
  a confidence number is not a probability or proof.
- The active tool only compares the checked-in ScenarioEvent and matching
  local CaveReturn fixture; it does not parse an external return, and the Cave
  makes no network or live simulation call.
- CaveReturn outcomes stay labeled illustrative and are not presented as
  evidence that proves a cause.
- Evidence selections use valid claim/source IDs and are distinct from a
  graded `correct_answer`.
- The player may keep, revise, qualify, or withhold judgment without losing
  XP or being shamed for an initial hypothesis.
- Reflection is optional, player-authored, and stored only by the existing
  local Cave checkpoint when explicitly saved; it is not sent to Bridge,
  simulation modules, or an AI service, and is not used to infer or diagnose
  the player's beliefs or traits.
- Completing the experiment alone grants no XP, quest completion, Hall
  fragment, TELE-TREE growth, or checkpoint mutation. Any later progression
  must use existing Cave-owned rules and be designed separately.
- Keyboard and accessible controls can complete the entire interaction.

## Persistence acceptance tests

These are proposed tests for implementing the UI flow; they do not claim new
persistence behavior. The experiment's partial UI state is transient in this
version of the design.

1. Saving an eligible learning record writes only to the local Cave
   checkpoint; a reload restores the saved record and its reflection.
2. Skipping reflection creates no saved learning record and does not prevent
   reviewing the fixture; it does not satisfy the Reflection Branch
   prerequisite.
3. Before all existing branch prerequisites are met, reloading preserves the
   root and any valid record but does not create a Reflection Branch.
4. After the root, saved record, and Hall Pattern are complete, branch growth
   survives reload and replay does not duplicate the branch or reward.
5. Unknown event, claim, or source references are rejected or surfaced; they
   do not mutate XP, quests, Hall state, branch state, or checkpoint data.
6. A failed checkpoint save is reported; the UI does not show success or
   advance progression.
7. Partially completed hypothesis/tool/evidence selections reset on reload in
   this design. If that behavior is changed, add a versioned checkpoint
   round-trip and migration test before implementation.

## Implemented first slice

**Slice name:** Basin Evidence Review v1  
**Target:** Extend the existing Cave Scenario Room; do not build a new region.

The existing Scenario Room now offers a progressive hypothesis, comparison,
evidence-inspection, and unscored assessment flow using the local fixture.
Review choices remain transient. An optional reflection can be saved through
the existing Cave-owned `ScenarioLearningRecord` path without completing the
scenario quest; the legacy Scenario Reflection v1 save-and-progression flow
remains available separately. Checkpoint v4, XP rules, and the CaveReturn
contract are unchanged. The flow makes no Bridge or simulation calls.

The implementation is recorded as **Implemented (Partially Verified)**:
focused unit, browser, and build checks pass, and the broader local health
path has passed twice. Full acceptance proof remains to be reconciled. See the
[Basin Evidence Review v1 test plan](./basin-evidence-adventure-v1-test-plan.md)
for exact results and the remaining gate.

### Implementation record

This breakdown is retained as a trace of the original implementation scope.

| ID | Task | Owner subsystem | Depends on | Status / evidence |
|---|---|---|---|---|
| `LEARN-01` | Reconcile the Basin fixture and stable claim/source IDs; keep cross-repository parity optional. | Cave scenario fixture; Hub contract audit | None | Implemented; fixture invariants and optional parity are covered by the Cave suite. |
| `LEARN-02` | Implement transient experiment state and guarded transitions. | Cave learning-flow state | `LEARN-01` | Implemented; focused reasoning-state tests pass. |
| `LEARN-03` | Add progressive evidence-review screens to the existing Scenario Room. | Cave Scenario Room UI | `LEARN-02` | Implemented; focused browser flow passes. |
| `LEARN-04` | Connect optional reflection saving and preserve progression gates. | Cave reflection and TELE-TREE progression | `LEARN-03` | Implemented; save, skip, reload, and no-progression checks pass. |
| `LEARN-05` | Add focused verification cases. | Cave test suite | `LEARN-02`, `LEARN-03`, `LEARN-04` | Implemented; unit suite passes. |
| `LEARN-06` | Run browser, persistence, and build validation; record results. | Cave end-to-end validation | `LEARN-05` | Focused browser tests, build, and two local health runs pass; full acceptance proof remains to be reconciled. |

## Verification test matrix

This matrix describes the bounded behavior to verify. Current execution
results are recorded in the test plan; any behavior outside the implemented
Basin slice remains proposed.

| Test | Verification owner (subsystem) | Setup / action | Expected proof |
|---|---|---|---|
| `scenario_event_mirror_matches_bridge_fixture` | Hub cross-repository contract audit; optional for Cave | Load the Bridge JSON fixture and Cave mirror when both repositories are present. | Event ID, claims, categories, confidence values, source references, uncertainties, and target safety flags match; Cave remains independently buildable. |
| `starts_with_no_hypothesis_or_evidence` | Cave experiment state | Open a fresh experiment session. | Starts at encounter; no hypothesis, tool, evidence refs, or assessment is selected. |
| `hypothesis_choice_is_not_graded` | Cave learning-flow state | Choose each hypothesis option, including insufficient evidence. | Each proceeds without correctness feedback, XP, quest completion, or state mutation. |
| `separates_observation_from_inference` | Cave evidence presentation | Review the reporting-gap claims and choose a possible cause. | Missed reports remain observations; the diversion remains an unverified claim; water availability remains unestablished. |
| `evidence_refs_resolve_to_fixture` | Cave fixture-reference boundary | Select valid and unknown claim/source IDs. | Valid refs are shown; unknown refs are rejected with a clear message and cannot advance the assessment. |
| `cave_return_outcomes_remain_illustrative` | Cave scenario-result presentation | Open the result screen. | Outcomes show their illustrative status and uncertainty; no copy states that an outcome proves a cause. |
| `assessment_can_be_kept_revised_or_withheld` | Cave belief-revision flow | Keep, revise, qualify, and choose insufficient evidence. | Each action is available without punishment or progression reward; selected evidence remains visible. |
| `reflection_can_be_skipped` | Cave reflection and progression boundary | Complete evidence review and skip the reflection prompt. | Review completes, no learning record is created, and Reflection Branch remains gated. |
| `saved_reflection_restores_without_session_state` | Cave checkpoint system | Save an eligible reflection, then reload. | Existing learning record restores locally; unsaved hypothesis/tool/evidence choices reset as specified. |
| `branch_requires_existing_prerequisites` | Cave TELE-TREE progression | Try growth with root, saved reflection, or Hall Pattern missing, then with all present. | Missing prerequisites block growth without mutation; eligible growth uses the current branch transition. |
| `branch_reload_and_replay_are_idempotent` | Cave checkpoint and TELE-TREE | Grow the eligible branch, reload, and replay the action. | One branch and one reward remain; root progression is unchanged. |
| `experiment_makes_no_bridge_or_simulation_call` | Cave experiment boundary | Mount the experiment flow with its local fixtures and observe its requests. | The experiment initiates no Bridge or simulation-module call; unrelated optional Hub telemetry is outside this assertion. |
| `save_failure_does_not_advance_progression` | Cave checkpoint adapter | Make local checkpoint storage fail during reflection save. | A visible failure is shown; no success-shaped fallback, XP, quest, or branch mutation occurs. |

Run the Cave unit/component tests, browser flow, and production build for the
new slice; continue running Bridge fixture tests independently. A passing
software suite verifies the bounded interaction, not broad learning
effectiveness. Any claim that players learned to distinguish observation
from inference needs a separate, consent-based playtest and recorded method.

## Scope and verification checklist

The implementation scope is complete. Remaining verification is tracked
separately so a passing focused flow is not mistaken for a full health pass.

- [x] Confirm the first slice is Basin Evidence Review v1, not a new region or
  live integration.
- [x] Reconcile the Cave mirror against the current Bridge fixture and keep
  the cross-repository audit optional to independent Cave builds.
- [x] Confirm the “Three-Day Basin Lag” wording remains an alternate concept
  unless its own fixture is explicitly approved.
- [x] Keep hypothesis, tool, evidence selection, and unsaved reflection
  transient; no checkpoint v4 schema change is in scope.
- [x] Preserve the current Scenario Reflection flow and the existing branch
  prerequisites; do not change `growFirstTeleTree()`, XP, or Hall ownership.
- [x] Confirm reflection remains player-authored and optional for reviewing
  the fixture; skipping it cannot satisfy the saved-reflection branch gate.
- [x] Map every acceptance criterion to an owner subsystem and at least one
  runnable verification case.
- [x] Implement the bounded data, UI behavior, and non-goals above.
- [x] Rerun the bounded local health journey: the refreshed isolated candidate
  passed twice. The original frame-stall cause remains unknown, and the
  journey does not prove a complete 3D-only traversal; see the
  [test plan](./basin-evidence-adventure-v1-test-plan.md).
- [ ] Reconcile each named acceptance criterion before calling the whole
  Basin slice **Verified**.

## Dream-to-Verified roadmap

Statuses apply to this learning-loop slice only. Moving one row to Verified
does not verify every subject, chamber, or Renzoverse repository.

| Status | Gate to enter the status | Evidence to record |
|---|---|---|
| **Dream** | The learning-loop vision is recorded, but has no bounded experiment or acceptance criteria. | Conversation or design-intent reference. |
| **Proposed** | A bounded experiment, learning objective, non-goals, owner, and acceptance criteria are written down. | This spec. No code or test result is implied. |
| **Implemented** | Basin Evidence Review v1 is built in the existing Cave flow, without changing unrelated Phase 1 progression or claiming a live integration. | Changed files and a working local route; list any incomplete criteria. |
| **Verified** | The acceptance criteria pass in focused tests and a browser run; build succeeds. Verify the existing learning-record and branch reload behavior. If new session state is made persistent, also verify its schema migration and replay behavior. | Named test/build results and browser observations. A software pass alone does not prove broad learning effectiveness. |
| **Superseded** | The design is intentionally replaced or retired. | Keep the prior decision, reason, replacement, owner, evidence, and location in the archaeology record. |

### Boundaries and non-goals

- No live Bridge, news, network feed, or external simulation connection.
- No real cybersecurity targets or operational security actions.
- No AI inference about a player's beliefs, emotions, or mental health.
- No required personal journaling and no transmission of reflection text.
- No new XP, quest, Hall, TELE-TREE, or persistence behavior in this slice.
- No new checkpoint fields for hypothesis, tool, or evidence selection without
  a separately reviewed migration design.
- No expansion into separate subject rooms until this thinking loop is
  implemented and its bounded behavior is verified.

