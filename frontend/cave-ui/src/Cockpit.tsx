import { useCallback, useRef, useState } from "react";
import { tracks } from "./course/tracks";
import {
  CAVE_CHAMBERS,
  applyEngineSnapshot,
  getVisibleChambers,
  initialCaveState,
  selectChamberState,
  setChamberModeState,
  stepChamberMetrics,
} from "./cave/chamberState";
import type { CaveChamberMeta, CaveWorldState } from "./cave/chamberState";
import {
  type Phase1State,
  claimPhase1GoldenBough,
  completeShadowWallChallenge,
  createPhase1State,
  enterPhase1Cave,
  growFirstTeleTree,
  isPhase2Unlocked,
  observeShadowWall,
} from "./cave/phase1Cave";
import { syncPhase1ToChamberState } from "./cave/phase1Sync";
import {
  CaveSceneViewport,
  type WorldInteractTarget,
} from "./cave/CaveSceneVeiwport";
import { RenzoverseTelemetryPanel } from "./cave/RenzoverseTelemetryPanel";
import { ShadowWallChamber } from "./game/chambers";
import WarmWatersHub from "./components/WarmWatersHub";
import { QuestJournal } from "./components/QuestJournal";
import { AvatarComparison } from "./components/AvatarComparison";
import { quests } from "./quests/questDefinitions";
import { completeQuestForEvent } from "./quests/questCatalog";
import {
  getQuestProgressStorage,
  loadQuestProgress,
  saveQuestProgress,
  type QuestProgressState,
  type QuestProgressStorage,
} from "./quests/questProgress";

export default function Cockpit() {
  const questStorageRef = useRef<QuestProgressStorage | null>(
    getQuestProgressStorage()
  );
  const questProgressRef = useRef<QuestProgressState | null>(null);
  const [questProgress, setQuestProgress] = useState<QuestProgressState>(() => {
    const loaded = loadQuestProgress(questStorageRef.current, quests);
    questProgressRef.current = loaded;
    return loaded;
  });
  const [xp, setXp] = useState(0);
  const [activeTrackId, setActiveTrackId] = useState(tracks[0]?.id ?? "operator_bootcamp");
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [caveState, setCaveState] = useState<CaveWorldState>(initialCaveState);
  const [phase1State, setPhase1State] = useState<Phase1State>(createPhase1State);
  const [phase1Message, setPhase1Message] = useState<string>(
    "Landfall made. Claim the Golden Bough to unlock the Cave gate."
  );
  const [showWarmWaters, setShowWarmWaters] = useState(true);
  const [showShadowWallSlice, setShowShadowWallSlice] = useState(true);
  const [showCaveScene, setShowCaveScene] = useState(true);
  const [showAvatarComparison, setShowAvatarComparison] = useState(false);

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

  const teleTreeLevel = phase1State.teleTreeBranches.length;
  const phase2Ready = isPhase2Unlocked(teleTreeLevel);

  const handleQuestEvent = useCallback((event: string) => {
    const current = questProgressRef.current;
    if (!current) return;

    const result = completeQuestForEvent(
      quests,
      current.completedQuestIds,
      event
    );
    if (!result.newlyCompleted) return;

    const next: QuestProgressState = {
      completedQuestIds: result.completedIds,
      notice: saveQuestProgress(
        questStorageRef.current,
        result.completedIds
      ),
    };
    questProgressRef.current = next;
    setQuestProgress(next);
  }, []);

  const applyPhase1Transition = useCallback((
    nextPhase1: Phase1State,
    message: string,
    xpReward = 0,
    didAdvance = true,
    questEvent?: string
  ) => {
    setPhase1State(nextPhase1);
    setPhase1Message(message);
    if (didAdvance) {
      setCaveState((prev) => syncPhase1ToChamberState(prev, nextPhase1));
      if (xpReward > 0) {
        setXp((prev) => prev + xpReward);
      }
      if (questEvent) {
        handleQuestEvent(questEvent);
      }
    }
  }, [handleQuestEvent]);

  function handleClaimGoldenBough() {
    const next = claimPhase1GoldenBough(phase1State);
    const newlyClaimed = !phase1State.hasGoldenBough;
    applyPhase1Transition(
      next,
      "Golden Bough claimed. The stone gate is unlocked.",
      newlyClaimed ? 50 : 0,
      newlyClaimed,
      newlyClaimed ? "golden-bough-claimed" : undefined
    );
  }

  function handleEnterCave() {
    const result = enterPhase1Cave(phase1State);
    applyPhase1Transition(result.state, result.message, result.entered ? 50 : 0, result.entered);
  }

  function handleObserveShadowWall() {
    const result = observeShadowWall(phase1State);
    const newlyObserved = result.observed && !phase1State.shadowWallObserved;
    applyPhase1Transition(
      result.state,
      result.message,
      newlyObserved ? 50 : 0,
      newlyObserved
    );
  }

  const handleWorldInteract = useCallback(
    (target: WorldInteractTarget) => {
      if (target === "golden-bough") {
        if (phase1State.hasGoldenBough) return;
        const next = claimPhase1GoldenBough(phase1State);
        applyPhase1Transition(
          next,
          "Golden Bough claimed. The stone gate is unlocked.",
          50,
          true,
          "golden-bough-claimed"
        );
        return;
      }

      if (target === "cave-entrance") {
        const result = enterPhase1Cave(phase1State);
        applyPhase1Transition(
          result.state,
          result.message,
          result.entered ? 50 : 0,
          result.entered
        );
        return;
      }

      if (target === "shadow-wall") {
        const result = observeShadowWall(phase1State);
        const newlyObserved = result.observed && !phase1State.shadowWallObserved;
        applyPhase1Transition(
          result.state,
          result.message,
          newlyObserved ? 50 : 0,
          newlyObserved
        );
        return;
      }

      const result = growFirstTeleTree(phase1State);
      const newlyGrown =
        result.unlocked && phase1State.teleTreeBranches.length === 0;
      applyPhase1Transition(
        result.state,
        result.message,
        newlyGrown ? 100 : 0,
        newlyGrown,
        newlyGrown ? "first-tele-tree-grown" : undefined
      );
    },
    [applyPhase1Transition, phase1State]
  );

  const handleShadowWallComplete = useCallback(
    (summary: { knowledge: number; insight: number; entropy: number }) => {
      const result = completeShadowWallChallenge(phase1State);
      if (!result.completed) {
        setPhase1Message(result.message);
        return;
      }

      setPhase1State(result.state);
      setCaveState((previous) =>
        syncPhase1ToChamberState(previous, result.state)
      );
      setPhase1Message(
        `Shadow Wall solved (Knowledge +${summary.knowledge}, Entropy ${summary.entropy}). ${result.message}`
      );
      if (result.newlyCompleted) setXp((prev) => prev + 100);
    },
    [phase1State]
  );

  function handleSelectChamber(chamber: CaveChamberMeta) {
    setCaveState((prev) => selectChamberState(prev, chamber));
  }

  function handleSelectWarmWatersChamber(chamberId: string) {
    const chamber = CAVE_CHAMBERS.find((candidate) => candidate.id === chamberId);
    if (!chamber) return;
    setCaveState((prev) => selectChamberState(prev, chamber));
    handleQuestEvent("warm-waters-chamber-selected");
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
        aria-label="Phase 1 Progression"
        style={{
          marginTop: 16,
          padding: 14,
          border: "1px solid #9ca3af",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            justifyContent: "space-between",
            fontSize: 13,
            marginBottom: 10,
          }}
        >
          <span>
            Act: <strong>Phase 1 — Threshold &amp; Shadow</strong>
          </span>
          <span>
            Stage: <code>{phase1State.step}</code>
          </span>
          <span>
            Character: <code>{caveState.activeCharacter}</code>
          </span>
          <span>
            Wave: <code>{caveState.waveBand}</code>
          </span>
          <span>
            Golden Bough:{" "}
            <strong>{phase1State.hasGoldenBough ? "Claimed" : "Unclaimed"}</strong>
          </span>
          <span>
            TELE-TREE Level: <strong>{teleTreeLevel}</strong>
            {phase2Ready ? " (Phase 2 Ready)" : ""}
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          <button type="button" onClick={handleClaimGoldenBough}>
            Claim Golden Bough
          </button>
          <button type="button" onClick={handleEnterCave}>
            Enter Cave
          </button>
          <button type="button" onClick={handleObserveShadowWall}>
            Observe Shadow Wall
          </button>
        </div>

        <pre
          style={{
            margin: 0,
            padding: 10,
            borderRadius: 6,
            background: "#f3f4f6",
            color: "#111827",
            fontFamily: "inherit",
            whiteSpace: "pre-wrap",
            fontSize: 13,
          }}
        >
          {phase1Message}
        </pre>
      </section>

      <QuestJournal
        quests={quests}
        completedQuestIds={questProgress.completedQuestIds}
        notice={questProgress.notice}
      />

      <section
        aria-label="Shadow Wall Vertical Slice"
        style={{
          marginTop: 16,
          padding: 14,
          border: "1px solid #9ca3af",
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
            marginBottom: showShadowWallSlice ? 12 : 0,
          }}
        >
          <div>
            <strong>Chamber 001 Vertical Slice — Shadow Wall</strong>
            <div style={{ fontSize: 12, color: "#4b5563" }}>
              WASD to move, E to observe, Q for PRE-WAVES, F to follow shadow source
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowShadowWallSlice((prev) => !prev)}
          >
            {showShadowWallSlice ? "Hide Chamber" : "Show Chamber"}
          </button>
        </div>

        {showShadowWallSlice &&
          (phase1State.enteredCave ? (
            <ShadowWallChamber onComplete={handleShadowWallComplete} />
          ) : (
            <p>Enter the Cave to access Chamber 001.</p>
          ))}
      </section>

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
              onClick={() => setShowCaveScene((prev) => !prev)}
              style={{ fontWeight: showCaveScene ? 700 : 400 }}
            >
              {showCaveScene ? "Hide 3D World" : "Show 3D World"}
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
            onSelectChamberId={handleSelectWarmWatersChamber}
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

        {showCaveScene && (
          <section aria-label="3D Cave World" style={{ marginTop: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 8,
                fontSize: 12,
                color: "#6b7280",
              }}
            >
              <span>
                Click the world, then use WASD/arrows to move Trog · drag to orbit · scroll to zoom
              </span>
              <button type="button" onClick={() => setShowAvatarComparison(true)}>
                Compare Trog avatars
              </button>
            </div>
            <RenzoverseTelemetryPanel />
            <CaveSceneViewport
              worldState={caveState}
              phase1State={phase1State}
              onInteract={handleWorldInteract}
              style={{ height: 420, borderRadius: 8 }}
            />
          </section>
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
            style={{ fontWeight: t.id === track?.id ? 700 : 400 }}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <h2>{currentModule?.title ?? "No Module"}</h2>
        {(currentModule?.lessons ?? []).map((lesson, idx) => {
          const key = `${track?.id ?? "track"}:${modIndex}:${idx}`;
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

      {showAvatarComparison && (
        <AvatarComparison onClose={() => setShowAvatarComparison(false)} />
      )}

      <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
        <button type="button" onClick={() => setXp((prev) => prev + 75)}>
          +75 XP
        </button>
        <button type="button" onClick={() => setXp((prev) => prev + 100)}>
          +100 XP
        </button>
      </div>
    </div>
  );
}