# Cave Save-State Schema

The Cave stores its world checkpoint in browser `localStorage` under
`renzos-cave.phase1-checkpoint.v3`. The JSON document's `version` is `3`.

```json
{
  "version": 3,
  "phase1State": {
    "step": "level-one-chamber",
    "hasLanded": true,
    "hasGoldenBough": true,
    "caveUnlocked": true,
    "enteredCave": true,
    "shadowWallObserved": true,
    "shadowWallChallengeCompleted": true,
    "teleTreeBranches": [
      {
        "id": "root-belief-branch",
        "title": "Root Branch: Shadows vs. Reality",
        "chain": ["Observation", "Shadow", "Belief"],
        "relic": "Mirror of Belief",
        "insight": "Observation, shadow, and belief."
      }
    ],
    "ancientTabletRead": true,
    "enteredLevelOne": true,
    "firstChamberRelicRecovered": true
  },
  "caveState": {
    "activeChamberId": "shadow-threshold",
    "activeCharacter": "trog",
    "chamberMode": "three",
    "waveBand": "d-wave",
    "fractalDepth": 2,
    "tension": 20,
    "ecology": 25,
    "komodoAlert": 15,
    "goldenBoughClaimed": true,
    "teleCell": {
      "signalStrength": 0,
      "coherence": 0,
      "status": "unknown"
    }
  },
  "completedQuestIds": [
    "golden-bough",
    "shadow-wall",
    "warm-waters",
    "first-chamber-relic"
  ],
  "playerPosition": { "x": 7.6, "z": -8.7 },
  "xp": 450,
  "hallOfEchoes": {
    "recordedFragments": ["observation"],
    "civilizationFragmentII": false,
    "xpAwarded": false
  }
}
```

## Fields

- `phase1State` is the authoritative route progression: Golden Bough, Cave
  entry, Shadow Wall, TELE-TREE branches, tablet, Level 1 entry, and the first
  chamber relic.
- `caveState` stores the selected chamber/character, chamber display mode,
  wave band, simulation metrics, Golden Bough state, and TELE-cell telemetry.
- `completedQuestIds` contains validated quest IDs. On load, these IDs are
  reconciled with `phase1State` so saved quest completion cannot put the world
  earlier than the route state.
- `playerPosition` stores the player's X/Z location. The camera orbit and
  transient UI state are not stored.
- `xp` stores the player's current XP total.
- `hallOfEchoes` stores the three validated fragment IDs, the Civilization
  Fragment II reward flag, and `xpAwarded`. Older checkpoints may omit it and
  load with empty Hall progress. The reward transition grants 100 XP once;
  loading the saved checkpoint restores the saved XP total and never awards
  XP.

## Migration and validation

The loader checks the v3 key first, then the v2 and v1 keys. It accepts
version-2 and version-1 documents and migrates them forward; absent Hall state
defaults to no fragments and no reward. The
`firstChamberRelicRecovered` flag defaults to `false` when absent. On the next
save, the checkpoint is written using v3.

If no checkpoint exists, the loader migrates quest IDs from
`renzos-cave.quest-progress.v1`, places the player at the default spawn, and
derives XP from restored Phase 1 milestones. Corrupt or unsupported checkpoint
data produces a visible notice and falls back to validated legacy quest
progress. Invalid Hall-only state resets Hall progress to its empty defaults
and displays a notice while preserving an otherwise valid Cave checkpoint.
Browser storage errors are also surfaced in the Quest Journal.

The checkpoint is saved after changes to Phase 1, cave state, quest progress,
player position, or XP, and once more on page hide using the most recent player
position.

Course lesson selections/completions, open dialogs, and the Shadow Wall
minigame's own save slots are outside this world-checkpoint schema.
