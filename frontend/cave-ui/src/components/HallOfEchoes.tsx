import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { HallOfEchoesState } from "../cave/phase1Cave";

interface HallOfEchoesProps {
  state: HallOfEchoesState;
  unlocked: boolean;
  onRecordObservation: () => void;
  onRecordMemory: () => void;
}

const OBSERVATION_LORE = "The first kingdom watched the stars.";
const MEMORY_LORE = "The second kingdom recorded what the first forgot.";
const MEMORY_SEQUENCE = ["blue", "blue", "gold"] as const;
type MemoryEchoChoice = (typeof MEMORY_SEQUENCE)[number];

export function HallOfEchoes({
  state,
  unlocked,
  onRecordObservation,
  onRecordMemory,
}: HallOfEchoesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pulseCount, setPulseCount] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [memoryAttempt, setMemoryAttempt] = useState<MemoryEchoChoice[]>([]);
  const [memoryFeedback, setMemoryFeedback] = useState("");
  const [memoryDemoStep, setMemoryDemoStep] = useState(-1);
  const [isMemoryDemoPlaying, setIsMemoryDemoPlaying] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const observationRecorded = state.recordedFragments.includes("observation");
  const memoryRecorded = state.recordedFragments.includes("memory");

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
    if (!isOpen || !isMemoryDemoPlaying) return;

    let nextStep = 1;
    const interval = window.setInterval(() => {
      if (nextStep === MEMORY_SEQUENCE.length) {
        setMemoryDemoStep(MEMORY_SEQUENCE.length);
        setIsMemoryDemoPlaying(false);
        window.clearInterval(interval);
        return;
      }
      setMemoryDemoStep(nextStep);
      nextStep += 1;
    }, 700);
    return () => window.clearInterval(interval);
  }, [isOpen, isMemoryDemoPlaying]);

  useEffect(() => {
    if (isOpen) dialogRef.current?.focus();
  }, [isOpen]);

  if (!unlocked) return null;

  function startMemoryDemo() {
    setMemoryAttempt([]);
    setMemoryFeedback("");
    setMemoryDemoStep(0);
    setIsMemoryDemoPlaying(true);
  }

  function openHall() {
    setPulseCount(observationRecorded ? 3 : 0);
    setFeedback("");
    setIsOpen(true);
    if (observationRecorded && !memoryRecorded) startMemoryDemo();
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
    startMemoryDemo();
  }

  function chooseMemoryEcho(choice: MemoryEchoChoice) {
    if (isMemoryDemoPlaying || memoryDemoStep < MEMORY_SEQUENCE.length) return;

    const nextAttempt = [...memoryAttempt, choice];
    if (choice !== MEMORY_SEQUENCE[memoryAttempt.length]) {
      setMemoryAttempt([]);
      setMemoryFeedback("The echo fades. Try again.");
      return;
    }

    if (nextAttempt.length === MEMORY_SEQUENCE.length) {
      onRecordMemory();
      setMemoryAttempt([]);
      setMemoryFeedback("Echo Fragment II recorded — 2/3 Echo Fragments.");
      return;
    }

    setMemoryAttempt(nextAttempt);
    setMemoryFeedback(`Sequence matched: ${nextAttempt.length}/3.`);
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key.toLowerCase() !== "e" ||
      event.repeat ||
      observationRecorded ||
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
      aria-label="Hall of Echoes Entrance"
      style={{
        marginTop: 16,
        padding: 14,
        border: "1px solid #67e8d0",
        borderRadius: 8,
        background: "#f0fdfa",
      }}
    >
      <h2 style={{ margin: "0 0 8px" }}>Hall of Echoes</h2>
      <p style={{ margin: "0 0 12px" }}>
        Observe the crystal and remember the echoes.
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
            {!observationRecorded ? (
              <>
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
                  {pulseCount > 0
                    ? `Pulse ${pulseCount} of 3`
                    : "Waiting for pulse 1 of 3"}
                </p>
                {pulseCount === 3 && (
                  <p>Cycle observed — press [E] to Attune Echo.</p>
                )}
                {feedback && (
                  <p role="status" aria-live="polite">
                    {feedback}
                  </p>
                )}
              </>
            ) : (
              <>
                <p data-testid="echo-fragment-lore">
                  Observation recorded: {OBSERVATION_LORE}
                </p>
                {feedback && (
                  <p role="status" aria-live="polite">
                    {feedback}
                  </p>
                )}
                <section aria-labelledby="memory-echo-title">
                  <h3 id="memory-echo-title">Memory Echo</h3>
                  {memoryRecorded ? (
                    <>
                      <p data-testid="memory-fragment-lore">
                        Memory recorded: {MEMORY_LORE}
                      </p>
                      {memoryFeedback && (
                        <p
                          role="status"
                          aria-live="polite"
                          data-testid="memory-feedback"
                        >
                          {memoryFeedback}
                        </p>
                      )}
                      <p>Echo Fragment II is already recorded.</p>
                    </>
                  ) : (
                    <>
                      <p>
                        Watch the sequence, then repeat it with the Blue and
                        Gold Echo stones.
                      </p>
                      <div
                        aria-live="polite"
                        data-testid="memory-demo-status"
                        role="status"
                      >
                        {isMemoryDemoPlaying
                          ? `Demonstration ${memoryDemoStep + 1} of 3: ${
                              MEMORY_SEQUENCE[memoryDemoStep] === "blue"
                                ? "Blue Echo, wave icon"
                                : "Gold Echo, star icon"
                            }`
                          : memoryDemoStep === MEMORY_SEQUENCE.length
                            ? "Sequence demonstrated. Repeat it with the stones."
                            : "Replay the sequence to observe it."}
                      </div>
                      {isMemoryDemoPlaying && (
                        <ol aria-label="Memory Echo demonstration">
                          {MEMORY_SEQUENCE.map((choice, index) => (
                            <li
                              key={`${choice}-${index}`}
                              aria-current={
                                index === memoryDemoStep ? "step" : undefined
                              }
                              style={{
                                color:
                                  index === memoryDemoStep
                                    ? "#67e8d0"
                                    : "#94a3b8",
                              }}
                            >
                              {index === memoryDemoStep
                                ? choice === "blue"
                                  ? "Blue Echo — wave icon"
                                  : "Gold Echo — star icon"
                                : "Echo"}
                            </li>
                          ))}
                        </ol>
                      )}
                      <p
                        aria-live="polite"
                        data-testid="memory-input-status"
                      >
                        Memory sequence: {memoryAttempt.length}/3
                      </p>
                      {memoryFeedback && (
                        <p
                          role="status"
                          aria-live="polite"
                          data-testid="memory-feedback"
                        >
                          {memoryFeedback}
                        </p>
                      )}
                      <div
                        role="group"
                        aria-label="Memory Echo choices"
                        style={{
                          display: "flex",
                          justifyContent: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          type="button"
                          aria-label="Blue Echo, wave icon"
                          disabled={
                            isMemoryDemoPlaying ||
                            memoryDemoStep < MEMORY_SEQUENCE.length
                          }
                          onClick={() => chooseMemoryEcho("blue")}
                        >
                          Blue Echo (wave)
                        </button>
                        <button
                          type="button"
                          aria-label="Gold Echo, star icon"
                          disabled={
                            isMemoryDemoPlaying ||
                            memoryDemoStep < MEMORY_SEQUENCE.length
                          }
                          onClick={() => chooseMemoryEcho("gold")}
                        >
                          Gold Echo (star)
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={
                          isMemoryDemoPlaying || memoryAttempt.length > 0
                        }
                        onClick={startMemoryDemo}
                        style={{ marginTop: 8 }}
                      >
                        Replay sequence
                      </button>
                    </>
                  )}
                </section>
              </>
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
              {!observationRecorded && (
                <button type="button" onClick={attuneEcho}>
                  Attune Echo
                </button>
              )}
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
