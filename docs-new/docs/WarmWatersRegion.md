# Warm Waters Region

**Status:** first spatial slice implemented; full region remains in development
**Role:** a quiet, readable hub after the first TELE-TREE branch and before the
deeper descent.

## Design intent

Warm Waters is a sanctuary for memory and orientation, not a combat arena or a
telemetry dashboard. It should turn the first quest's observations into a
small, revisitable place where players can review what they learned, choose a
chamber, and save progress.

The 3D Cave now contains a compact Warm Waters arch, a rippling Memory Pool,
and an Ancient Tablet. Growing the first TELE-TREE branch opens the passage;
reading the tablet records the first civilization fragment in the Quest
Journal. The [`WarmWatersHub.tsx`](../../frontend/cave-ui/src/components/WarmWatersHub.tsx)
remains an optional cockpit panel with chamber-selection controls, not the
authoritative source of quest completion.

## Spatial layout

```text
Shadow Wall approach
        |
  Dragon Gate — return route / descent threshold
        |
  Lantern Shore —— TELE-TREE Root Nexus
        |                     |
  Echo-Stone Ring —— Memory Pool
        |
  Lore Tablet Shelf
        |
  Chamber Gates: Shadow Threshold | Twin Observation | Threshold of Wrath
                 Wayfinder's Passage | Passage of Legacy
```

Keep the first version compact: one pool, a short loop path, three readable
landmarks, and clearly marked chamber exits. The five chamber names and guides
already exist in [`chamberState.ts`](../../frontend/cave-ui/src/cave/chamberState.ts).
Use those definitions rather than inventing a parallel chamber registry.

## Interactions

| Landmark | Interaction | Learning / reward |
|---|---|---|
| Memory Pool | Read the ripple animation; a replayable observation puzzle is still planned. | Memory Seed; a journal entry distinguishing observation from inference (planned). |
| Ancient Tablet | Press `[E]` nearby, or use the accessible **Read Ancient Tablet** control after the passage opens. | Civilization Fragment I; the inscription is recorded in the completed Warm Waters quest. |
| Echo-Stone Ring | Activate three stones in the order the player encountered the clues. A wrong order gives a gentle hint and allows another attempt. | Echo Fragment; reinforces recall without a fail state. |
| Lore Tablet Shelf | Inspect authored, short-form cards for the Cave's route, characters, and one learning concept. | Lore entries; readable again from the journal. |
| TELE-TREE Root Nexus | Show completed and available branches; selecting a branch opens its associated chamber or lesson. | A navigation map, not a second source of quest truth. |
| Chamber Gates | Select one of the existing five chamber presets and travel into that chamber. | New route destination; existing character and chamber state remain authoritative. |

The `ancient-tablet-read` event completes Warm Waters once, after the Shadow
Wall quest unlocks it. Selecting a chamber in the cockpit does not complete the
quest or award XP.

## Visual and audio direction

- Geothermal water is the central light source: calm blue-green reflections,
  shallow shoreline, and restrained steam rather than heavy fog.
- Use warm lanterns to mark the safe loop and cool light to distinguish the
  pool, echo stones, and exits.
- TELE-TREE roots should lead the eye between the memory landmarks and chamber
  gates, while preserving the existing tree silhouette.
- Prefer assets already found by Asset Archaeology. If none fit, prototype with
  simple Three.js geometry and existing Cave textures before commissioning or
  adding new dependencies.
- Optional sound cues should be short and local; the region remains fully
  playable with audio disabled.

## State and accessibility

- The Warm Waters quest, Phase 1 route, chamber state, XP, and player position
  persist in the versioned Cave checkpoint.
- The memory sequence is planned to be replayable without consuming or erasing
  a clue.
- Every `[E]` interaction also has a visible button or keyboard-accessible
  equivalent, with focusable controls and live status feedback.
- Color is never the only signal for active, completed, or unavailable
  landmarks.
- The optional Hub telemetry panel remains read-only and can be unavailable
  without blocking the region or its quests.

## Build sequence

1. [x] Add the compact 3D arch, Memory Pool, tablet landmark, and ripple effect.
2. [x] Open the passage after the first TELE-TREE branch and add solid-object
   movement constraints.
3. [x] Record the Ancient Tablet inscription through the Warm Waters quest and
   show it in the Quest Journal after reload.
4. [ ] Add the Memory Pool observation puzzle and persist its replayable clue.
5. [ ] Add Echo Stones and additional Lore Tablets as replayable, data-backed
   interactions.
6. Connect chamber gates to the existing chamber registry and add a browser
   health-check route through the region.

## Definition of done

A player who completes the first TELE-TREE quest can enter Warm Waters, read
the first lore artifact in-world, and revisit it in the Quest Journal after
reload. The memory puzzle and spatial chamber gates remain future work. No
live external service or new repository is required.
