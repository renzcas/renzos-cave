# cave-ui

The active 3D cave client. It keeps Phase 1 gameplay local and reads the
Renzoverse Hub's validated Spine v1 world and telemetry snapshots without
sending commands to the simulation.

## Run with the Hub API

Start the Hub's read-only API server from the `Renzoverse-Hub/Renzoverse-main`
repository:

```powershell
python -m spine_runtime.viewer_server --host 127.0.0.1 --port 8010
```

Then start `cave-ui` from this directory:

```powershell
npm run dev
```

Vite proxies `/api/*` to the Hub server. The Hub API validates the authored
world and latest telemetry files before returning them. The cave panel reports
unavailable or stale data explicitly; it does not fabricate a snapshot.

To serve the production build through the same Hub API, build the app and pass
its `dist` directory as the Hub server's `--site` argument:

```powershell
npm run build
python -m spine_runtime.viewer_server --host 127.0.0.1 --port 8010 --site "C:\path\to\renzos-cave-main\frontend\cave-ui\dist"
```

The Hub reads telemetry from its configured snapshot file. A connected API does
not by itself mean CaveSharp is running or producing fresh snapshots; check the
displayed snapshot timestamp and Hub connection status.

## Quest system

Quest definitions live in `src/quests/quests.yaml`. The catalog validates its
IDs, prerequisites, completion events, and dependency cycles before rendering.
Golden Bough, Shadow Wall, and Warm Waters are wired to existing Cave actions;
Scenario Evidence Review and Reflection Branch are wired to the local
Scenario Room and TELE-TREE flow. Other unavailable regions stay visibly
planned until implemented. Quest rewards are relics and learning milestones,
not extra XP. Completed quest IDs are saved in browser storage.

## ScenarioEvent and Reflection Branch

The Cave includes a fictional, fixture-backed Scenario Room. It lets players
review dated source notes, distinguish evidence from an unverified claim, and
save a private reflection. The sample `ScenarioEvent` and `CaveReturn`
contracts are documented in the sibling `Renzoverse-Bridge` repository; the
Cave currently uses a local fixture mirror, not a Bridge runtime connection.
No live feeds or WW3 College, BIG_ANIMAL, or Renzo-Hacker-Lab adapters are
connected.

The route is additive to the existing Phase 1 root-tree progression:
Phase 1 TELE-TREE root → Scenario Evidence Review → Hall of Echoes Pattern →
Reflection Branch. Branch growth requires the root, saved reflection, and Hall
Pattern; replays do not duplicate the branch or its XP. The reflection and
branch provenance are stored in the Cave checkpoint (v4), which migrates
existing v1–v3 checkpoints. Bridge contracts do not carry player reflection,
quest completion, XP, or checkpoint state.
See the [Scenario Reflection v1 milestone](../../docs-new/vertical-slices/scenario-reflection-v1.md)
for recorded validation, suggested edge cases, and the proposed next slice.

## Cave health check

Install the project's dependencies and Chromium once:

```powershell
npm install
npx playwright install chromium
```

For a complete check that starts Vite if needed, verifies the browser-rendered
3D scene and playable quest slice, and optionally opens the Cave:

```powershell
& "..\..\..\..\Renzoverse-Hub\Renzoverse-main\scripts\check_cave_health.ps1" -OpenBrowser
```

The script treats a failed optional `/api/*` telemetry feed as a warning when
the Cave itself renders and responds correctly. Run the browser test directly
against an already-running Cave with `npm run test:health`.
