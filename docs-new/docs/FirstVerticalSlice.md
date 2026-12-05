# First Playable Vertical Slice

**Status:** Verified for the local fixture-based browser health path;
broader slice acceptance verification remains incomplete.
**Goal:** a new player completes one short, understandable journey without using
developer controls or relying on a live Hub API.

## Player promise

> Arrive at Landfall, claim the Golden Bough, enter the Cave, question the
> Shadow Wall, and awaken the first TELE-TREE branch.

Keep this slice focused on the existing route. Do not gate completion on the
four-level ascent, external engines, telemetry, or new repositories.

## Current implementation

- [`WorldScene.js`](../../frontend/cave-ui/src/cave/WorldScene.js) contains the
  Golden Bough, Cave Entrance, Shadow Wall, first TELE-TREE, Warm Waters arch,
  Memory Pool, Ancient Tablet, circle/box obstacle collision, and a 13-unit
  movement boundary.
- The Three.js canvas supports movement and `[E]` interactions at the Golden
  Bough, Cave Entrance, Shadow Wall, and TELE-TREE seed. The seed appears after
  the Shadow Wall challenge is solved; pressing `[E]` nearby grows the branch.
  An accessible **Awaken TELE-TREE** control uses the same transition.
- After the TELE-TREE grows, its passage opens. The Ancient Tablet can be read
  with `[E]` nearby or with the accessible UI fallback; the inscription is
  saved as the Warm Waters quest's journal lore.
- [`phase1Cave.ts`](../../frontend/cave-ui/src/cave/phase1Cave.ts) owns the
  Golden Bough, entry, observation, challenge-completion, and first-branch
  rules.
- [`quests.yaml`](../../frontend/cave-ui/src/quests/quests.yaml) defines the
  Golden Bough, Shadow Wall, Warm Waters, and First Echo quests. The versioned
  checkpoint stores Phase 1 progression, chamber state, validated quest IDs,
  player X/Z position, and XP; see the [save-state schema](./SaveStateSchema.md).
  Existing quest-progress saves migrate at the default spawn; invalid
  checkpoint data reports a notice and falls back to validated quest progress.
- After the Ancient Tablet is read, a compact Level 1 arch, tunnel, and gate
  appear. The gate opens through the shared `[E]` interaction, revealing the
  Resonance Chamber, its shard relic, and the First Echo quest. The larger
  labyrinth beyond is intentionally not built.
- [`ShadowWallChamber.tsx`](../../frontend/cave-ui/src/game/chambers/ShadowWallChamber.tsx)
  is a playable 2D puzzle with obstacle collision and save slots. The 3D
  explorer loads Emberblade as a temporary static avatar; the primitive Trog
  remains visible as a fallback, and the comparison modal still previews both
  candidate GLBs.

## Player flow

| Beat | Player action | Required feedback and state |
|---|---|---|
| Landfall | Learn movement; approach the Golden Bough | Show a clear objective and `[E] Claim the Golden Bough` only in range. |
| Threshold | Claim the Bough and approach the gate | Animate the gate opening once; show a short confirmation and complete Quest 1. |
| Cave Entrance | Walk through and interact with the entrance | Prevent passage before the Bough; after entry, update the objective and checkpoint. |
| Shadow Wall | Approach and press `[E]` to observe | Show the observation prompt, a concise story beat, and the next objective. |
| Shadow challenge | Solve Chamber 001 | Keep the current safe puzzle; its success reveals the TELE-TREE seed but does not award the branch. |
| TELE-TREE | Approach the visible seed and press `[E]` to awaken the prepared branch | Animate growth, record one relic/reward, and complete Quest 2. |
| Warm Waters | Pass through the opened arch and press `[E]` by the Ancient Tablet | Show the inscription, record Civilization Fragment I in the journal, and persist the Warm Waters quest. |
| Level 1 entrance | Read the tablet, approach the doorway, and press `[E]` | Open the gate and reveal the first chamber. |
| First Echo | Enter the Resonance Chamber and press `[E]` at the shard | Record the relic, discovery, XP, and First Echo quest once. |
| Checkpoint | Reload after making progress | Restore Phase 1, chamber, quest, XP, and player-position state. |

Use the same transition functions for keyboard, mouse, and accessible UI
controls. UI controls remain available as fallback, but should not be required
for the main route.

## Authoritative progression state

Keep the sequence explicit and one-way:

```text
landfall
  -> golden-bough-claimed
  -> entered-cave
  -> shadow-wall-observed
  -> shadow-challenge-completed
  -> tele-tree-awakened
  -> shadow-wall quest complete
  -> warm-waters tablet read
  -> Level 1 entrance
  -> First Echo relic recovered
```

`shadowWallChallengeCompleted` records Chamber 001 completion and reveals the
seed without growing it. `tele-tree-awakened` is emitted once when the first
branch is added through the `[E]` interaction. The Resonance Shard is only
recoverable after entering Level 1 and completes the First Echo quest once.
Checkpoint loading reconciles saved quest IDs with Phase 1 state so a later
quest cannot restore the player to an earlier stage.

Persist the Phase 1 checkpoint and quest IDs together as one versioned save
record. Validate the record on load; never restore a later quest while placing
the player at an earlier stage. Corrupt or unsupported checkpoint data produces
a visible notice and falls back to validated legacy quest progress.

## Slice acceptance criteria

1. A clean profile starts at Landfall with no completed Phase 1 quests.
2. `[E]` activates only the nearest available target within interaction range;
   repeating a keypress or clicking twice cannot duplicate quest rewards or XP.
3. Gate, wall, and perimeter movement barriers cannot be crossed by walking
   diagonally or by moving along their edges. Add collision for any solid
   boulders/props placed in the route; movement should slide along obstacles
   rather than trap the player.
4. TELE-TREE is visible before awakening, has its own proximity target, and
   grows only after the Shadow Wall challenge is complete. Its quest event is
   one-time; fallback UI uses the same transition.
5. After reload, the player resumes with Phase 1, chamber, quest, XP, and
   position state consistent with completed quests.
6. The Level 1 entrance reveals a navigable first chamber; the Resonance Shard
   completes its quest once and persists after reload.
7. Missing or invalid Emberblade GLBs fall back to the primitive Trog without
   preventing the world from loading.
8. The browser health check verifies a rendered WebGL canvas, one-time quest
   completion, checkpoint restoration, and no fatal page or JavaScript console
   errors. The optional Hub telemetry feed may remain unavailable.

## Final verification note: local browser path

Two earlier `npm run test:health` runs passed: one test in approximately
1.8 minutes, followed by one test in approximately 2.5 minutes. The test
reaches the Reflection Branch, checks its visible Quest Journal status and
the message in the expanded Scenario Room disclosure, and checks the branch
status and message after reload.

One earlier Shadow Wall timeout was traced to a test locator expecting
`Shadow` after puzzle completion changed the target label to `Bird`. The
locator now accepts either label and checks chamber completion; it does not
explicitly assert the label transition itself. Earlier runs reached the
Reflection Branch but exposed an assertion against a collapsed disclosure;
the test now opens it as well as checking the visible quest status.

The health test checks the WebGL canvas and earlier Cave progression, then
hides the 3D view for the later Hall, Basin, and reflection steps. Major route actions
use accessible UI controls, so these passes do not establish a complete
proximity-and-keyboard-only 3D traversal or every acceptance criterion above.
The optional Hub `/api/world/v1/current` endpoint returned HTTP 502 and is
outside this local Cave health gate.

Subsequent isolated checkpoint verification encountered three full-health
timeouts on the Ancient Tablet and TELE-TREE controls. After the later
offscreen-rendering change, a refreshed source-isolated candidate passed the
health journey twice, along with the focused Basin and viewport checks.
The cause of the observed frame stalls remains unknown; the locator fix does
not explain those later timeouts. Shared-file approval and broader acceptance
remain open. See the
[Basin test plan](../vertical-slices/basin-evidence-adventure-v1-test-plan.md).

Other recorded checks: `npm run test:unit` passed 88 tests, the focused Basin
browser tests passed 2/2, and `npm run build` passed with the existing Vite
large-chunk warning.

## Character asset decision

The inventory found these candidate files in the active Cave UI:

- [Axehorn Brute GLB](../../frontend/cave-ui/src/assets/Meshy_AI_Axehorn_Brute_1022154537_texture.glb)
- [Emberblade Warrior GLB](<../../frontend/cave-ui/src/assets/Meshy_AI_Emberblade_Warrior_St_1022153558_texture (2).glb>)
- A separate local `Trog.blend` source was inventoried outside the repository;
  it is not a browser-ready GLB or part of this candidate.

The inventory also found backup/download copies. The active project contains
two Axehorn files with identical SHA-256 hashes, so treat them as one model,
not two alternatives. The comparison modal previews the Axehorn and Emberblade
against the primitive Trog. Both GLBs load as one static mesh with no skinning
or animations. Emberblade is now the temporary in-world avatar; the primitive
Trog remains the fallback, and Emberblade still needs rigging/animation before
it can be treated as a final character choice.

## Implementation order

1. [x] Persist Phase 1, chamber, quest, XP, and player-position state together
   as one validated checkpoint, including migration from legacy quest saves.
2. [x] Add the TELE-TREE proximity target and route it through the existing
   Phase 1 transition.
3. [x] Add focused movement tests for solid-prop collision and boundary
   resolution.
4. [x] Preview both candidate GLBs and use Emberblade temporarily with the
   primitive Trog as a visible fallback.
5. [x] Run the unit, production-build, and browser health checks from a fresh
   profile.

## Out of scope

New biomes, live simulation commands, network-dependent quest progression,
combat, new repositories, and committing or pushing changes. Back up the
milestone only after the user reviews and requests publication.
