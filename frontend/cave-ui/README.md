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
