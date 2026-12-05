# Hall of Echoes Design

**Status:** Fragments I and II are playable and saved; Fragment III remains design-only
**Route:** Resonance Chamber -> Hall of Echoes
**Scope rule:** This is the only planned room after the Resonance Chamber. Do
not start Hyperborea, Lemuria, Atlantis, Machine Depths, Volcano Lake, or other
new levels until this room is playable, saveable, and tested.

## Player promise

Recover three Echo Fragments by observing, remembering, and recognizing
patterns. The room has no combat, timer penalty, or consumable resource.

## First-visit clarity checklist

- **First five seconds:** Make the Echo Crystal the room's obvious focal point;
  keep decorative stones visually quieter.
- **One-screen instruction:** Show only: **Watch the crystal's three pulses.
  Then press `[E]` to Attune Echo.** Keep the accessible button beside the
  prompt.
- **Progress feedback:** Display `Pulse 1 of 3`, `Pulse 2 of 3`, and
  `Pulse 3 of 3`. After the third pulse, keep `Cycle observed — press `[E]`
  to Attune Echo` visible until the player acts.
- **Early input:** Before the cycle completes, show **Observe all three pulses
  first**. This is guidance, not a failed puzzle attempt.
- **Fragment I success:** Light the crystal and show **Echo Fragment I
  recorded — 1/3 Echo Fragments**. A short optional chime and the journal line
  reinforce the same event.
- **Puzzle failure:** Sequence and glyph errors apply to Fragments II and III,
  not Fragment I. For those later puzzles, explain the mismatch, reset only
  the current attempt, and allow retry without XP loss.
- **Scope clarity:** Do not introduce later-level lore or mechanics in the
  first interaction.

## Quest

| Field | Definition |
|---|---|
| ID | `echoes-of-first-kingdom` |
| Title | Echoes of the First Kingdom |
| Region | Level 1 - Hall of Echoes |
| Unlock | Complete `first-chamber-relic` by recovering the Resonance Shard |
| Objective | Recover the Observation, Memory, and Pattern Echo Fragments |
| Learning | Observation, memory, and pattern recognition |
| Completion | All three fragment flags are recorded |
| Completion event | `hall-of-echoes-complete` |
| Reward | Civilization Fragment II and 100 XP, once |
| Journal entry | The kingdoms were separated by ages, yet the patterns remained the same. The Cave remembers. |

The three fragments contribute to one quest and one final reward. Recording
any fragment, completing the quest, or granting its XP must be idempotent.

## Hall progress UI

Show one `Echoes of the First Kingdom` entry in the Quest Journal after
`first-chamber-relic` is complete. Keep it in progress until all three
fragments are recorded; collecting Fragment I or II must not mark the quest
complete.

The entry contains:

- A text count, such as **Echo Fragments recorded: 1/3**, and a labeled
  progress bar.
- A checklist with each fragment named and its state: **Observation —
  Recorded**, **Memory — Available**, **Pattern — Locked**.
- Lore only for fragments that have been recorded.
- The final reward shown as **Locked — record all three fragments** until 3/3;
  at 3/3 show Civilization Fragment II and the one-time 100 XP reward.

The Quest Journal is the authoritative progress display and stays separate
from the quest catalog. The Hall panel handles the current interaction and
shows Observation and Memory feedback and lore without duplicating the
aggregate progress count.

## Room interactions

### 1. Observation Echo - attend to the pulse

- Place one large Echo Crystal at the room entrance.
- On entry, the crystal starts a slow three-pulse cycle. Show a visible
  `Pulse 1 of 3` / `Pulse 2 of 3` / `Pulse 3 of 3` status and an optional
  sound cue.
- After pulse three, keep the prompt visible: **Cycle observed — press `[E]`
  to Attune Echo**. The player can interact any time after that; there is no
  narrow timing window. An accessible **Attune Echo** button invokes the same
  transition.
- Pressing `[E]` early gives the clear hint **Observe all three pulses first**.
  The crystal repeats its cycle until the fragment is collected.
- Success records the Observation Fragment and its journal line:
  *The first kingdom watched the stars.*
- The crystal remains readable after completion; it cannot grant the fragment
  twice.

This tests noticing a repeated signal, not reaction speed. There is no narrow
input window.

### 2. Memory Echo - repeat the sequence

- Unlock this interaction after Observation is recorded. Show three labeled
  sequence marks: **Blue (wave icon), Blue (wave icon), Gold (star icon)**.
- Present two response stones: **Blue Echo (wave icon)** and **Gold Echo (star
  icon)**. The player selects Blue twice, then Gold. Labels and icons accompany
  color everywhere.
- Demonstrate the fixed sequence before each attempt. A **Replay sequence**
  button is available whenever the player is not entering a sequence. There is
  no timer or narrow input window.
- Show attempt progress (`0/3`, `1/3`, `2/3`). A correct choice advances the
  count with immediate feedback. The controls support Tab plus Enter/Space.
  A wrong choice says **The echo fades. Try again.**, resets only the current
  attempt to `0/3`, and leaves Fragment I untouched.
- Success records only the Memory Fragment, updates Hall progress to `2/3`,
  and shows its journal line:
  *The second kingdom recorded what the first forgot.*
- The completed Memory interaction remains safe to revisit: it cannot add a
  duplicate fragment, complete the quest, or award XP.

Color is never the only cue: each stone has a distinct icon and text label.
The sequence is fixed, visible, and replayable.

### 3. Pattern Echo - match the glyph

- The wall repeats the visible motif **Open Ring, Crescent, Open Ring,
  Crescent**. Three echo choices appear; selecting **Open Ring** correctly
  extends the alternating pattern.
- Distractors are a closed ring and a reflected crescent, so the player must
  recognize the motif and match the exact glyph.
- The player selects the exact match using `[E]` or an accessible labeled
  control. A wrong choice explains whether shape or orientation differed and
  allows another attempt.
- Success records the Pattern Fragment and its journal line:
  *The third kingdom mistook memory for wisdom.*

Use explicit glyph names and orientation labels in accessible text; color is
not required to solve it. Do not randomize the puzzle.

## State and persistence

Reuse the Cave checkpoint and quest systems. Do not add a separate save store.

- Persist the validated `HallOfEchoesState` in the Cave checkpoint, with
  `recordedFragments`, `civilizationFragmentII`, and `xpAwarded`.
- Keep `civilizationFragmentII` and `xpAwarded` in the same Hall state. The
  final-fragment transition sets both once and returns a 100 XP reward only
  when `xpAwarded` was previously false.
- Derive quest completion from all three fragments and persist the planned quest
  ID `echoes-of-first-kingdom` in `completedQuestIds`.
- Record the Civilization Fragment II journal entry once when the quest
  completes. On load, restore the saved XP total and Hall flags; never infer or
  re-grant XP from `civilizationFragmentII`.
- Continue saving player X/Z position through the existing checkpoint.
- Persist collected fragments, not a partially entered sequence or current
  wrong-attempt state. After reload, incomplete puzzles can be replayed.
- The checkpoint schema/key is version 3
  (`renzos-cave.phase1-checkpoint.v3`). Load in order v3, v2, v1, then legacy
  quest progress. Older formats initialize Hall state to no recorded
  fragments and no reward while preserving existing route, quest, XP, and
  position data wherever that format already stores them.
- Invalid fragment values must be rejected or normalized using the
  checkpoint's existing validation/reporting behavior; they must not
  accidentally complete the quest.

## Saved-progress test plan

### Unit tests

1. A fresh Phase 1 state has no Echo Fragments and cannot complete the quest.
2. Each correct interaction records only its own fragment; wrong attempts
   leave the corresponding flag unset and remain retryable.
3. The quest and Civilization Fragment II are awarded only after all three
   fragments are recorded.
4. Repeating an interaction or completion event does not duplicate the quest,
   lore entry, Civilization Fragment II, or 100 XP.
5. A v4 checkpoint round-trip preserves each fragment flag,
   `civilizationFragmentII`, `xpAwarded`, XP, and player position.
6. Version-3 and version-2 checkpoints load with valid existing Hall state
   preserved, or default Hall state when absent, while preserving valid route
   state, completed quests, XP, and position.
7. A version-1 checkpoint still migrates through the supported migration
   chain; all Echo Fragments default to unset and prior fields retain their
   existing migration behavior.
8. Legacy quest-only saves still migrate with Echo Fragments unset and retain
   their existing default-spawn and XP-derivation behavior.
9. Malformed or unknown fragment values do not complete the quest, award XP,
   or discard otherwise valid Cave progress; reset Hall progress to defaults
   and show a notice.
10. Out-of-order fragment lists are rejected on save and reset only Hall
    progress on load, preserving otherwise valid Cave progress and showing a
    notice.

### Fragment I acceptance criteria

1. The Hall and its quest remain locked until `first-chamber-relic` is
   completed.
2. On entering, the crystal is visually identifiable as the single interactive
   focal point and shows the one-screen instruction.
3. The crystal visibly counts all three pulses and keeps its attune prompt
   available after the final pulse; no timing window is required.
4. Pressing `[E]` before pulse three does not grant progress, awards no XP,
   and shows the early-interaction hint.
5. After pulse three, both `[E]` and the accessible button record the same
   Observation Fragment and journal line exactly once, with clear visual
   feedback.
6. The Quest Journal reports one of three fragments collected; the final quest
   reward remains locked and no XP is awarded.
7. Repeating the interaction after recording does not duplicate the fragment,
   journal entry, quest progress, or XP.
8. Reloading after Fragment I restores it as collected, leaves Fragments II
   and III available, and restores the player's position without duplicating
   rewards.

### Browser route and reload test

1. Complete the existing route through the Resonance Shard and enter the Hall
   of Echoes.
2. Before the Resonance Shard is recovered, confirm the Hall entry and its
   interactions are unavailable. Afterward, confirm the Quest Journal shows
   Hall progress and the reward is still locked.
3. Verify Fragment I's pulse counter and early-interaction hint; collect it
   with `[E]`. Confirm the Journal shows Observation recorded and progress 1/3.
4. Reload and confirm Fragment I and its lore remain recorded, Fragments II
   and III remain unrecorded, the player remains at the saved position, and XP
   is unchanged.
5. Replay the Memory demonstration. Confirm its sequence is Blue-Blue-Gold,
   attempt progress updates after correct choices, and input is keyboard
   accessible.
6. Enter a wrong Memory sequence. Confirm only the attempt resets to 0/3, the
   Observation Fragment remains recorded, and neither XP nor quest completion
   changes.
7. Replay the sequence and enter Blue-Blue-Gold. Confirm only Memory is
   recorded, progress becomes 2/3, its lore appears, and the final reward
   remains locked with no XP awarded.
8. Reload and confirm Observation and Memory remain recorded exactly once,
   Pattern remains available, player position is restored, and XP is
   unchanged. Repeating the Memory interaction must not duplicate progress.
9. When Fragment III is later implemented, extend the browser test to verify
   that exactly the third fragment completes the quest and grants the final
   reward once.

## Remaining definition of done

- Implement Fragment III with a keyboard-accessible interaction.
- Each fragment can be earned once, with unlimited non-punitive retries.
- The quest and single reward complete only after all fragments are collected.
- Progress, journal entry, quest completion, and player position survive
  reloads and supported checkpoint migrations.
- Focused unit tests and the browser route/reload test pass.
- No additional level, external repository integration, or new persistence
  architecture is introduced.
