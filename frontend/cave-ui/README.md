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
the remaining quests stay visibly planned until their regions are implemented.
Quest rewards are relics and learning milestones, not extra XP. Completed quest
IDs are saved in browser storage.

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
