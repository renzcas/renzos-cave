import { useEffect, useState } from "react";
import {
  fetchRenzoverseSnapshot,
  type RenzoverseSnapshot,
} from "./renzoverseTelemetry";

type FeedStatus = "connecting" | "connected" | "stale" | "unavailable";

interface FeedState {
  status: FeedStatus;
  data: RenzoverseSnapshot | null;
  error: string | null;
}

const INITIAL_STATE: FeedState = {
  status: "connecting",
  data: null,
  error: null,
};

const STATUS_LABELS: Record<FeedStatus, string> = {
  connecting: "Connecting",
  connected: "Connected",
  stale: "Stale — showing last valid snapshot",
  unavailable: "Unavailable",
};

export function RenzoverseTelemetryPanel() {
  const [feed, setFeed] = useState<FeedState>(INITIAL_STATE);

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    let activeController: AbortController | null = null;

    const refresh = async () => {
      if (inFlight) return;
      inFlight = true;
      const controller = new AbortController();
      activeController = controller;

      try {
        const data = await fetchRenzoverseSnapshot(controller.signal);
        if (disposed) return;
        setFeed({ status: "connected", data, error: null });
      } catch (error) {
        if (disposed || controller.signal.aborted) return;
        const message =
          error instanceof Error ? error.message : "Unknown telemetry error";
        setFeed((previous) => ({
          status: previous.data ? "stale" : "unavailable",
          data: previous.data,
          error: message,
        }));
      } finally {
        inFlight = false;
        if (activeController === controller) {
          activeController = null;
        }
      }
    };

    void refresh();
    const intervalId = window.setInterval(() => {
      void refresh();
    }, 5000);

    return () => {
      disposed = true;
      window.clearInterval(intervalId);
      activeController?.abort();
    };
  }, []);

  const world = feed.data?.world;
  const telemetry = feed.data?.telemetry;

  return (
    <section
      aria-label="Renzoverse Simulation Feed"
      style={{
        marginBottom: 12,
        padding: 12,
        border: "1px solid #d1d5db",
        borderRadius: 8,
        background: "#f8fafc",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <strong>Renzoverse Spine v1 — read-only</strong>
        <span aria-live="polite">
          Feed: <strong>{STATUS_LABELS[feed.status]}</strong>
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "6px 16px",
          marginTop: 8,
          fontSize: 13,
        }}
      >
        <span>World: <strong>{world?.name ?? "—"}</strong></span>
        <span>ID: <code>{world?.worldId ?? "—"}</code></span>
        <span>Tick: <strong>{telemetry?.tick ?? "—"}</strong></span>
        <span>Threat: <strong>{telemetry?.threat ?? "—"}</strong></span>
        <span>CTA: <strong>{telemetry?.cta ?? "—"}</strong></span>
        <span>Corruption: <strong>{telemetry?.corruption ?? "—"}</strong></span>
        <span>Creatures: <strong>{telemetry?.creatures.length ?? "—"}</strong></span>
        <span>
          Snapshot time:{" "}
          <strong>
            {telemetry
              ? new Date(telemetry.generatedAt).toLocaleString()
              : "—"}
          </strong>
        </span>
      </div>
      {feed.error && (
        <div role="status" style={{ marginTop: 6, color: "#9b1c1c", fontSize: 12 }}>
          {feed.error}
        </div>
      )}
      <div style={{ marginTop: 6, color: "#4b5563", fontSize: 12 }}>
        The Hub supplies validated snapshots; this viewer does not send commands
        to CaveSharp.
      </div>
    </section>
  );
}
