import {
  getQuestStatus,
  getUnmetPrerequisites,
  type QuestDefinition,
} from "../quests/questCatalog";
import type {
  HallOfEchoFragmentId,
  HallOfEchoesState,
} from "../cave/phase1Cave";

interface QuestJournalProps {
  quests: readonly QuestDefinition[];
  completedQuestIds: readonly string[];
  notice: string | null;
  hallOfEchoes: HallOfEchoesState;
  hallUnlocked: boolean;
  scenarioUnlocked: boolean;
  hallPatternRecorded: boolean;
}

const STATUS_LABELS = {
  available: "Available",
  locked: "Locked",
  completed: "Complete",
  planned: "Planned — not playable yet",
} as const;

export function QuestJournal({
  quests,
  completedQuestIds,
  notice,
  hallOfEchoes,
  hallUnlocked,
  scenarioUnlocked,
  hallPatternRecorded,
}: QuestJournalProps) {
  const hallFragmentRows: Array<{
    id: HallOfEchoFragmentId;
    title: string;
    available: boolean;
    lore: string;
  }> = [
    {
      id: "observation",
      title: "Observation Fragment",
      available: true,
      lore: "The first kingdom watched the stars.",
    },
    {
      id: "memory",
      title: "Memory Fragment",
      available: hallOfEchoes.recordedFragments.includes("observation"),
      lore: "The second kingdom recorded what the first forgot.",
    },
    {
      id: "pattern",
      title: "Pattern Fragment",
      available: hallOfEchoes.recordedFragments.includes("memory"),
      lore: "The third kingdom mistook memory for wisdom.",
    },
  ];
  const hallRecordedCount = hallOfEchoes.recordedFragments.length;
  const hallComplete = hallOfEchoes.civilizationFragmentII;
  const completedCount = quests.filter(
    (quest) => getQuestStatus(quest, completedQuestIds) === "completed"
  ).length + (hallUnlocked && hallComplete ? 1 : 0);
  const questCount = quests.length + (hallUnlocked ? 1 : 0);

  return (
    <section
      aria-label="Quest Journal"
      style={{
        marginTop: 16,
        padding: 14,
        border: "1px solid #9ca3af",
        borderRadius: 8,
      }}
    >
      <h2 style={{ marginTop: 0, marginBottom: 8 }}>Quest Journal</h2>
      <p style={{ marginTop: 0 }}>
        {completedCount} of {questCount} quests complete. Rewards and lore are
        recorded once when their milestones are reached.
      </p>
      {notice && (
        <p role="status" style={{ color: "#9b1c1c" }}>
          {notice}
        </p>
      )}
      <ol style={{ display: "grid", gap: 8, paddingLeft: 24 }}>
        {quests.map((quest) => {
          const catalogStatus = getQuestStatus(quest, completedQuestIds);
          const scenarioLocked =
            quest.id === "scenario-evidence-review" && !scenarioUnlocked;
          const patternLocked =
            quest.id === "reflection-branch" &&
            completedQuestIds.includes("scenario-evidence-review") &&
            !hallPatternRecorded;
          const status =
            catalogStatus === "completed"
              ? catalogStatus
              : scenarioLocked || patternLocked
                ? "locked"
                : catalogStatus;
          const unmet = getUnmetPrerequisites(quest, completedQuestIds);
          const prerequisiteTitles = unmet
            .map((id) => quests.find((candidate) => candidate.id === id)?.title)
            .filter((title): title is string => Boolean(title));
          const lockExplanation = scenarioLocked
            ? "Complete Phase 1 and grow the first TELE-TREE root."
            : patternLocked
              ? "Record the Hall of Echoes Pattern Fragment."
              : null;

          return (
            <li
              key={quest.id}
              data-quest-id={quest.id}
              data-quest-status={status}
              style={{
                padding: 10,
                border: "1px solid #d1d5db",
                borderRadius: 6,
                background: status === "completed" ? "#f0fdf4" : "#f8fafc",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <strong>{quest.title}</strong>
                <span>{STATUS_LABELS[status]}</span>
              </div>
              <div style={{ marginTop: 5, fontSize: 13 }}>
                <strong>Objective:</strong> {quest.objective}
              </div>
              <div style={{ marginTop: 3, fontSize: 13 }}>
                <strong>Learn:</strong> {quest.learning}
              </div>
              <div style={{ marginTop: 3, fontSize: 13 }}>
                <strong>Reward:</strong> {quest.reward}
              </div>
              {status === "completed" && quest.lore && (
                <div style={{ marginTop: 8, fontSize: 13 }}>
                  <strong>Recorded lore:</strong> {quest.lore}
                </div>
              )}
              {status === "locked" && (
                <div style={{ marginTop: 3, fontSize: 12, color: "#4b5563" }}>
                  {lockExplanation ??
                    `Unlocks after: ${prerequisiteTitles.join(", ")}`}
                </div>
              )}
            </li>
          );
        })}
        {hallUnlocked && (
          <li
            data-testid="hall-of-echoes-quest"
            data-quest-id="echoes-of-first-kingdom"
            data-quest-status={
              hallComplete
                ? "completed"
                : hallRecordedCount > 0
                  ? "in-progress"
                  : "available"
            }
            style={{
              padding: 10,
              border: "1px solid #99f6e4",
              borderRadius: 6,
              background: hallComplete ? "#f0fdf4" : "#f0fdfa",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <strong>Echoes of the First Kingdom</strong>
              <span>
                {hallComplete
                  ? "Complete"
                  : hallRecordedCount > 0
                    ? "In progress"
                    : "Available"}
              </span>
            </div>
            <div style={{ marginTop: 5, fontSize: 13 }}>
              <strong>Objective:</strong> Recover the Observation, Memory, and
              Pattern Echo Fragments.
            </div>
            <div style={{ marginTop: 3, fontSize: 13 }}>
              <strong>Learn:</strong> Observe, remember, and recognize patterns.
            </div>
            <div style={{ marginTop: 8, fontSize: 13 }}>
              <strong>Progress:</strong> Echo Fragments recorded:{" "}
              {hallRecordedCount}/3
            </div>
            <progress
              aria-label="Echo Fragments progress"
              max={3}
              value={hallRecordedCount}
              style={{ width: "100%", marginTop: 4 }}
            />
            <ul
              aria-label="Echo Fragment checklist"
              style={{ display: "grid", gap: 4, paddingLeft: 22 }}
            >
              {hallFragmentRows.map((fragment) => {
                const recorded =
                  hallOfEchoes.recordedFragments.includes(fragment.id);
                const status = recorded
                  ? "Recorded"
                  : fragment.available
                    ? "Available"
                    : "Locked";
                return (
                  <li
                    key={fragment.id}
                    data-testid={`hall-fragment-${fragment.id}`}
                    data-fragment-status={status.toLowerCase()}
                  >
                    {fragment.title} — {status}
                    {recorded && (
                      <div style={{ marginTop: 2, fontSize: 12 }}>
                        <strong>Recorded lore:</strong> {fragment.lore}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div style={{ marginTop: 8, fontSize: 13 }}>
              <strong>Reward:</strong>{" "}
              {hallComplete
                ? "Civilization Fragment II and 100 XP"
                : "Locked — record all three Echo Fragments"}
            </div>
            {hallComplete && (
              <div style={{ marginTop: 8, fontSize: 13 }}>
                <strong>Recorded lore:</strong> The kingdoms were separated by
                ages, yet the patterns remained the same. The Cave remembers.
              </div>
            )}
          </li>
        )}
      </ol>
    </section>
  );
}
