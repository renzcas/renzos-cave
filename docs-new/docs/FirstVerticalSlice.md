# First Playable Vertical Slice

**Status:** implementation draft
**Goal:** a new player completes one short, understandable journey without using
developer controls or relying on a live Hub API.

## Player promise

> Arrive at Landfall, claim the Golden Bough, enter the Cave, question the
> Shadow Wall, and awaken the first TELE-TREE branch.

Keep this slice focused on the existing route. Do not gate completion on the
four-level ascent, external engines, telemetry, or new repositories.

## Current implementation

- [`WorldScene.js`](../../frontend/cave-ui/src/cave/WorldScene.js) contains the
  Golden Bough, Cave Entrance, Shadow Wall, first TELE-TREE, a 13-unit movement
  boundary, and gate/wall movement constraints.
- The Three.js canvas supports movement and `[E]` interactions at the Golden
  Bough, Cave Entrance, Shadow Wall, and TELE-TREE seed. The seed appears after
  the Shadow Wall challenge is solved; pressing `[E]` nearby grows the branch.
- [`phase1Cave.ts`](../../frontend/cave-ui/src/cave/phase1Cave.ts) owns the
  Golden Bough, entry, observation, challenge-completion, and first-branch
  rules.
- [`quests.yaml`](../../frontend/cave-ui/src/quests/quests.yaml) defines the
  Golden Bough and Shadow Wall quests. The quest journal persists completion
  IDs, but the Phase 1 world state currently starts fresh after reload.
- [`ShadowWallChamber.tsx`](../../frontend/cave-ui/src/game/chambers/ShadowWallChamber.tsx)
  is a playable 2D puzzle with obstacle collision and save slots. The 3D
  avatar is currently built from primitive geometry; the avatar comparison
  modal previews it alongside the Axehorn and Emberblade candidates.

## Player flow

| Beat | Player action | Required feedback and state |
|---|---|---|
| Landfall | Learn movement; approach the Golden Bough | Show a clear objective and `[E] Claim the Golden Bough` only in range. |
| Threshold | Claim the Bough and approach the gate | Animate the gate opening once; show a short confirmation and complete Quest 1. |
| Cave Entrance | Walk through and interact with the entrance | Prevent passage before the Bough; after entry, update the objective and checkpoint. |
| Shadow Wall | Approach and press `[E]` to observe | Show the observation prompt, a concise story beat, and the next objective. |
| Shadow challenge | Solve Chamber 001 | Keep the current safe puzzle; its success reveals the TELE-TREE seed but does not award the branch. |
| TELE-TREE | Approach the visible seed and press `[E]` to awaken the prepared branch | Animate growth, record one relic/reward, complete Quest 2, and save a resumable checkpoint. |
| Quest complete | Review the journal and continue | Show completion, learning takeaway, and the next available destination: Warm Waters. |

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
```

`shadowWallChallengeCompleted` records Chamber 001 completion and reveals the
seed without growing it. `tele-tree-awakened` is emitted once when the first
branch is added through the `[E]` interaction. The Phase 1 checkpoint and quest
IDs still need to be persisted together.

Persist the Phase 1 checkpoint and quest IDs together as one versioned save
record. Validate the record on load; never restore a later quest while placing
the player at an earlier stage. A corrupt or unsupported save should show a
visible notice and offer a clean restart rather than silently claiming success.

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
5. After reload, the player resumes at a valid checkpoint consistent with
   completed quests. Do not persist quest completion while resetting the world
   to an earlier state.
6. Missing or invalid character GLBs fall back to the current primitive Trog
   without preventing the world from loading.
7. The browser health check verifies a rendered WebGL canvas, one-time quest
   completion, checkpoint restoration, and no fatal page or JavaScript console
   errors. The optional Hub telemetry feed may remain unavailable.

## Character asset decision

The inventory found these candidate files in the active Cave UI:

- [Axehorn Brute GLB](../../frontend/cave-ui/src/assets/Meshy_AI_Axehorn_Brute_1022154537_texture.glb)
- [Emberblade Warrior GLB](<../../frontend/cave-ui/src/assets/Meshy_AI_Emberblade_Warrior_St_1022153558_texture (2).glb>)
- A separate [`Trog.blend`](<C:/Users/rjcas/OneDrive/Documents/Trog.blend>) source exists, but it is not a browser-ready GLB.

The inventory also found backup/download copies. The active project contains
two Axehorn files with identical SHA-256 hashes, so treat them as one model,
not two alternatives. The comparison modal previews the Axehorn and Emberblade
against the current primitive Trog. Both GLBs load as one static mesh with no
skinning or animations, so neither is ready to replace the in-world avatar
without further rigging and animation work. Keep the primitive avatar as
fallback; no final candidate has been selected.

## Implementation order

1. [ ] Persist Phase 1 completion and quest IDs together as one validated
   checkpoint.
2. [x] Add the TELE-TREE proximity target and route it through the existing
   Phase 1 transition.
3. [ ] Add focused movement tests for the current gate/wall/boundary and new
   solid-prop collision.
4. [x] Preview the two candidate GLBs; keep the primitive avatar until a
   rigged, animated candidate is ready.
5. [x] Run the unit, production-build, and browser health checks from a fresh
   profile.

## Out of scope

New biomes, live simulation commands, network-dependent quest progression,
combat, new repositories, and committing or pushing changes. Back up the
milestone only after the user reviews and requests publication.
