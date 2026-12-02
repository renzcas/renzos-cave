# Warm Waters Region

**Status:** region design draft
**Role:** a quiet, readable hub after the first TELE-TREE branch and before the
deeper descent.

## Design intent

Warm Waters is a sanctuary for memory and orientation, not a combat arena or a
telemetry dashboard. It should turn the first quest's observations into a
small, revisitable place where players can review what they learned, choose a
chamber, and save progress.

The current [`WarmWatersHub.tsx`](../../frontend/cave-ui/src/components/WarmWatersHub.tsx)
is a visual cockpit panel with three stations, art cards, and chamber-selection
buttons. It is not yet a spatial 3D region. The design below extends that
existing slice rather than replacing the Cave or adding another engine.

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
| Memory Pool | Press `[E]` to replay the player's Golden Bough and Shadow Wall observations as a short sequence; choose which observation supports a conclusion. | Memory Seed; a journal entry distinguishing observation from inference. |
| Echo-Stone Ring | Activate three stones in the order the player encountered the clues. A wrong order gives a gentle hint and allows another attempt. | Echo Fragment; reinforces recall without a fail state. |
| Lore Tablet Shelf | Inspect authored, short-form cards for the Cave's route, characters, and one learning concept. | Lore entries; readable again from the journal. |
| TELE-TREE Root Nexus | Show completed and available branches; selecting a branch opens its associated chamber or lesson. | A navigation map, not a second source of quest truth. |
| Chamber Gates | Select one of the existing five chamber presets and travel into that chamber. | New route destination; existing character and chamber state remain authoritative. |

The current `warm-waters-chamber-selected` quest event is a useful prototype
trigger, but clicking a cockpit button is not a satisfying region-discovery
condition. Once the spatial area exists, replace that trigger with an explicit
first-interaction event such as completing the Memory Pool clue. Keep the quest
completion idempotent and do not award extra XP for merely opening a panel.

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

- Entering Warm Waters creates a checkpoint after the first branch is saved.
- The memory sequence is replayable; it never consumes or erases a clue.
- Every `[E]` interaction also has a visible button or keyboard-accessible
  equivalent, with focusable controls and live status feedback.
- Color is never the only signal for active, completed, or unavailable
  landmarks.
- The optional Hub telemetry panel remains read-only and can be unavailable
  without blocking the region or its quests.

## Build sequence

1. Convert the current panel's three cards into authored landmark definitions
   while keeping its existing fallback presentation.
2. Add a compact spatial loop and collision-tested shoreline.
3. Add the Memory Pool interaction and one persisted clue; connect the Warm
   Waters quest to that event.
4. Add Echo Stones and Lore Tablets as replayable, data-backed interactions.
5. Connect chamber gates to the existing chamber registry and add a browser
   health-check route through the region.

## Definition of done

A player who completes the first TELE-TREE quest can enter Warm Waters, learn
the route from the space itself, solve the memory clue, revisit its result,
save, reload, and continue through one of the existing chamber gates. No live
external service or new repository is required.
