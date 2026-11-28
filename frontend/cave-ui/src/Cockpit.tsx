import { useState } from "react";
import { tracks } from "./course/tracks";
import {
  CAVE_CHAMBERS,
  applyEngineSnapshot,
  getVisibleChambers,
  initialCaveState,
  selectChamberState,
  selectChamberByIdState,
  setChamberModeState,
  stepChamberMetrics,
} from "./cave/chamberState";
import type { CaveChamberMeta, CaveWorldState } from "./cave/chamberState";
import WarmWatersHub from "./components/WarmWatersHub";
import HallOfMirrors from "./components/HallOfMirrors";

export default function Cockpit() {
  const [xp, setXp] = useState(0);
  const [activeTrackId, setActiveTrackId] = useState(tracks[0]?.id ?? "operator_bootcamp");
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [caveState, setCaveState] = useState<CaveWorldState>(initialCaveState);
const [showWarmWaters, setShowWarmWaters] = useState(true);
  const [showMirrors, setShowMirrors] = useState(true);

  const visibleChambers = getVisibleChambers(caveState.chamberMode);
  const activeChamber: CaveChamberMeta | undefined =
    CAVE_CHAMBERS.find((c) => c.id === caveState.activeChamberId) ??
    visibleChambers[0] ??
    CAVE_CHAMBERS[0];

  const track = tracks.find((t) => t.id === activeTrackId) ?? tracks[0];
  const modules = track?.modules ?? [];
  const modIndex = modules.length ? Math.min(activeModuleIndex, modules.length - 1) : 0;
  const currentModule = modules[modIndex];
  const level = Math.floor(xp / 500) + 1;

  function handleSelectChamber(chamber: CaveChamberMeta) {
    setCaveState((prev) => selectChamberState(prev, chamber));
  }

  function handleProbeChamber() {
    setCaveState((prev) => stepChamberMetrics(prev, 10, 5));
    setXp((prev) => prev + 25);
  }

  function handleSimulateSnapshot() {
    if (!activeChamber) return;
    setCaveState((prev) =>
      applyEngineSnapshot(prev, {
        source: "cavesharp-telemetry",
        character: activeChamber.character,
        chamberId: activeChamber.id,
        fractalDepth: prev.fractalDepth + 1,
        threat: 0.45,
        corruption: 0.2,
      })
    );
  }

  function toggleLesson(lessonKey: string) {
    if (completed.includes(lessonKey)) return;
    setCompleted((prev) => [...prev, lessonKey]);
    setXp((prev) => prev + 50);
  }

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 24, maxWidth: 940 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>Cave Cockpit</h1>
        <div>
          <strong>XP: {xp}</strong> | <strong>Level: {level}</strong>
        </div>
      </header>

      <section
        aria-label="Chamber and Character Bar"
        style={{
          marginTop: 16,
          padding: 14,
          border: "1px solid #d1d5db",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 10,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {visibleChambers.map((chamber) => {
              const isSelected = chamber.id === activeChamber?.id;
              return (
                <button
                  key={chamber.id}
                  type="button"
                  onClick={() => handleSelectChamber(chamber)}
                  style={{ fontWeight: isSelected ? 700 : 400 }}
                >
                  {chamber.title} ({chamber.character})
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              onClick={() => setCaveState((prev) => setChamberModeState(prev, "three"))}
              style={{ fontWeight: caveState.chamberMode === "three" ? 700 : 400 }}
            >
              3 Chambers
            </button>
            <button
              type="button"
              onClick={() => setCaveState((prev) => setChamberModeState(prev, "all"))}
              style={{ fontWeight: caveState.chamberMode === "all" ? 700 : 400 }}
            >
              All 5
            </button>
            <button
              type="button"
              onClick={() => setShowWarmWaters((prev) => !prev)}
              style={{ fontWeight: showWarmWaters ? 700 : 400 }}
            >
              {showWarmWaters ? "Hide Warm Waters" : "Warm Waters Hub"}
            </button>
            <button
              type="button"
              onClick={() => setShowMirrors((prev) => !prev)}
              style={{ fontWeight: showMirrors ? 700 : 400 }}
            >
              {showMirrors ? "Hide Hall of Mirrors" : "Hall of Mirrors"}
            </button>
          </div>
        </div>

        {showWarmWaters && activeChamber && (
          <WarmWatersHub
            activeChamberId={activeChamber.id}
            activeCharacter={activeChamber.character}
            fractalDepth={caveState.fractalDepth}
            tension={caveState.tension}
            ecology={caveState.ecology}
            chamberOptions={CAVE_CHAMBERS.map((c) => ({
              id: c.id,
              title: c.title,
              character: c.character,
            }))}
            onSelectChamberId={(chamberId) =>
              setCaveState((prev) => selectChamberByIdState(prev, chamberId))
            }
          />
        )}

        {showMirrors && (
          <HallOfMirrors
            tension={caveState.tension}
            ecology={caveState.ecology}
            fractalDepth={caveState.fractalDepth}
            signalStrength={
              (caveState as { teleCell?: { signalStrength?: number } }).teleCell
                ?.signalStrength
            }
            coherence={
              (caveState as { teleCell?: { coherence?: number } }).teleCell
                ?.coherence
            }
            activeCharacter={caveState.activeCharacter}
            activeChamberId={caveState.activeChamberId}
            lastSource={caveState.lastSource}
          />
        )}

        {activeChamber && (
          <div style={{ marginTop: 12, display: "flex", gap: 14, alignItems: "flex-start" }}>
            <img
              src={activeChamber.spriteUrl}
              alt={activeChamber.character}
              width={64}
              height={64}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
              style={{ borderRadius: 6, objectFit: "cover" }}
            />
            <div>
              <div>
                <strong>{activeChamber.roleLabel}</strong> — Chamber: <code>{activeChamber.id}</code>
              </div>
              <p style={{ margin: "6px 0" }}>{activeChamber.prompt}</p>
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                Sprite: <code>{activeChamber.spriteUrl}</code> | GLB:{" "}
                <code>{activeChamber.glbUrl}</code>
                {caveState.lastSource ? (
                  <>
                    {" "}
                    | Source: <code>{caveState.lastSource}</code>
                  </>
                ) : null}
              </div>
              <div
                style={{
                  marginTop: 8,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <span>
                  Depth: <strong>{caveState.fractalDepth}</strong> | Tension:{" "}
                  <strong>{caveState.tension}</strong> | Ecology:{" "}
                  <strong>{caveState.ecology}</strong>
                </span>
                <button type="button" onClick={handleProbeChamber}>
                  Probe Chamber (+10 Tension, +5 Ecology, +25 XP)
                </button>
                <button type="button" onClick={handleSimulateSnapshot}>
                  Apply Test Snapshot
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
        {tracks.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveTrackId(t.id);
              setActiveModuleIndex(0);
            }}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <h2>{currentModule?.title ?? "No Module"}</h2>
        {(currentModule?.lessons ?? []).map((lesson, idx) => {
          const key = `${track?.id ?? "track"}-${modIndex}-${idx}`;
          const isDone = completed.includes(key);
          return (
            <div key={key} style={{ marginBottom: 10 }}>
              <span>{lesson} </span>
              <button type="button" disabled={isDone} onClick={() => toggleLesson(key)}>
                {isDone ? "Completed" : "Complete (+50 XP)"}
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
        <button type="button" onClick={() => setXp((prev) => prev + 75)}>
          Lab (+75 XP)
        </button>
        <button type="button" onClick={() => setXp((prev) => prev + 100)}>
          Challenge (+100 XP)
        </button>
      </div>
    </div>
  );
}



