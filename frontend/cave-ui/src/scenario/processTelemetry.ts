export const processTelemetryActions = [
  "experiment_started",
  "hypothesis_created",
  "tool_selected",
  "evidence_viewed",
  "evidence_reference_added",
  "comparison_completed",
  "evidence_review_completed",
  "belief_revised",
  "reflection_skipped",
  "reflection_saved",
  "hall_pattern_completed",
  "experiment_completed",
] as const;

export type ProcessTelemetryAction =
  (typeof processTelemetryActions)[number];

export interface ProcessTelemetryEvent {
  readonly schemaVersion: "1.0.0";
  readonly runId: string;
  readonly sequence: number;
  readonly event: ProcessTelemetryAction;
}

export interface ProcessTelemetrySession {
  record(event: ProcessTelemetryAction): void;
  snapshot(): readonly ProcessTelemetryEvent[];
  close(): void;
}

const allowedActions = new Set<string>(processTelemetryActions);

export function createProcessTelemetrySession(
  optedIn = false
): ProcessTelemetrySession {
  if (!optedIn) {
    return {
      record: () => undefined,
      snapshot: () => [],
      close: () => undefined,
    };
  }

  if (typeof globalThis.crypto?.randomUUID !== "function") {
    throw new Error("Secure random IDs are unavailable for process telemetry.");
  }

  let runId: string | null = globalThis.crypto.randomUUID();
  const events: ProcessTelemetryEvent[] = [];
  let closed = false;

  return {
    record(event) {
      if (closed) {
        return;
      }
      if (!allowedActions.has(event)) {
        throw new Error("The process telemetry event is not allowlisted.");
      }
      if (!runId) {
        throw new Error("The process telemetry session has no active run.");
      }
      events.push({
        schemaVersion: "1.0.0",
        runId,
        sequence: events.length + 1,
        event,
      });
    },
    snapshot() {
      return events.map((event) => ({ ...event }));
    },
    close() {
      closed = true;
      runId = null;
      events.length = 0;
    },
  };
}
