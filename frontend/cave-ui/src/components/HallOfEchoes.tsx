import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { HallOfEchoesState } from "../cave/phase1Cave";

interface HallOfEchoesProps {
  state: HallOfEchoesState;
  unlocked: boolean;
  onRecordObservation: () => void;
}

const OBSERVATION_LORE = "The first kingdom watched the stars.";

export function HallOfEchoes({
  state,
  unlocked,
  onRecordObservation,
}: HallOfEchoesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [feedback, setFeedback] = useState("");
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const observationRecorded = state.recordedFragments.includes("observation");
  const recordedCount = state.recordedFragments.length;

  useEffect(() => {
    if (!isOpen || observationRecorded) return;

    let pulses = 0;
    const interval = window.setInterval(() => {
      pulses += 1;
      setPulseCount(pulses);
      if (pulses === 3) window.clearInterval(interval);
    }, 1200);
    return () => window.clearInterval(interval);
  }, [isOpen, observationRecorded]);

  useEffect(() => {
    if (isOpen) dialogRef.current?.focus();
  }, [isOpen]);

  if (!unlocked) return null;

  function openHall() {
    setPulseCount(observationRecorded ? 3 : 0);
    setFeedback("");
    setIsOpen(true);
  }

  function attuneEcho() {
    if (observationRecorded) {
      setFeedback("Echo Fragment I is already recorded.");
      return;
    }
    if (pulseCount < 3) {
      setFeedback("Observe all three pulses first.");
      return;
    }

    onRecordObservation();
    setFeedback("Echo Fragment I recorded — 1/3 Echo Fragments.");
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key.toLowerCase() !== "e" ||
      event.repeat ||
      (event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.matches("input, textarea, select")))
    ) {
      return;
    }
    event.preventDefault();
    attuneEcho();
  }

  return (
    <section
      aria-label="Hall of Echoes Quest"
      data-testid="hall-of-echoes-quest"
      style={{
        marginTop: 16,
        padding: 14,
        border: "1px solid #67e8d0",
        borderRadius: 8,
        background: "#f0fdfa",
      }}
    >
      <h2 style={{ margin: "0 0 8px" }}>Echoes of the First Kingdom</h2>
      <p style={{ margin: "0 0 8px" }}>
        Recover the Observation, Memory, and Pattern Echo Fragments.
      </p>
      <p style={{ margin: "0 0 8px" }} aria-live="polite">
        Echo Fragments recorded: {recordedCount}/3
      </p>
      {observationRecorded && (
        <p data-testid="observation-lore" style={{ margin: "0 0 8px" }}>
          Recorded lore: {OBSERVATION_LORE}
        </p>
      )}
      <p style={{ margin: "0 0 12px" }}>
        Civilization Fragment II and 100 XP unlock after all three fragments.
      </p>
      {!isOpen ? (
        <button type="button" onClick={openHall}>
          Enter Hall of Echoes
        </button>
      ) : (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hall-of-echoes-title"
          tabIndex={-1}
          onKeyDown={handleDialogKeyDown}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 20,
            display: "grid",
            placeItems: "center",
            overflowY: "auto",
            padding: 20,
            background:
              "radial-gradient(ellipse at center, #183d42 0%, #101a25 52%, #080b12 100%)",
            color: "#f8fafc",
          }}
        >
          <section
            style={{
              width: "min(520px, 100%)",
              padding: 24,
              border: "1px solid #67e8d0",
              borderRadius: 12,
              background: "rgba(10, 23, 31, 0.92)",
              textAlign: "center",
              boxShadow: "0 0 40px rgba(103, 232, 208, 0.14)",
            }}
          >
            <h2 id="hall-of-echoes-title" style={{ marginTop: 0 }}>
              Hall of Echoes
            </h2>
            <p>Watch the crystal&apos;s three pulses. Then press [E] to Attune Echo.</p>
            <svg
              role="img"
              aria-label="Echo Crystal"
              viewBox="0 0 120 150"
              width="120"
              height="150"
              style={{
                display: "block",
                margin: "12px auto",
                transform: pulseCount > 0 ? "scale(1.05)" : "scale(1)",
                transition: "transform 250ms ease, filter 250ms ease",
                filter:
                  pulseCount > 0
                    ? "drop-shadow(0 0 18px #67e8d0)"
                    : "drop-shadow(0 0 4px #31565b)",
              }}
            >
              <polygon
                points="60,5 103,48 86,130 60,145 34,130 17,48"
                fill="url(#echo-crystal-fill)"
                stroke="#a5f3e7"
                strokeWidth="3"
              />
              <path
                d="M60 5 60 145M17 48 60 73 103 48M34 130 60 73 86 130"
                fill="none"
                stroke="rgba(226, 255, 250, 0.72)"
                strokeWidth="2"
              />
              <defs>
                <linearGradient id="echo-crystal-fill" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#d4fff8" />
                  <stop offset="48%" stopColor="#46c8be" />
                  <stop offset="100%" stopColor="#173a64" />
                </linearGradient>
              </defs>
            </svg>
            <p aria-live="polite" data-testid="echo-pulse-status">
              {observationRecorded
                ? "Echo Fragment I recorded — 1/3 Echo Fragments."
                : pulseCount > 0
                  ? `Pulse ${pulseCount} of 3`
                  : "Waiting for pulse 1 of 3"}
            </p>
            {pulseCount === 3 && !observationRecorded && (
              <p>Cycle observed — press [E] to Attune Echo.</p>
            )}
            {feedback && (
              <p role="status" aria-live="polite">
                {feedback}
              </p>
            )}
            {observationRecorded && (
              <p data-testid="echo-fragment-lore">
                {OBSERVATION_LORE}
              </p>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 8,
                flexWrap: "wrap",
                marginTop: 16,
              }}
            >
              <button type="button" onClick={attuneEcho}>
                Attune Echo
              </button>
              <button type="button" onClick={() => setIsOpen(false)}>
                Leave Hall of Echoes
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
