import {
  getQuestStatus,
  getUnmetPrerequisites,
  type QuestDefinition,
} from "../quests/questCatalog";

interface QuestJournalProps {
  quests: readonly QuestDefinition[];
  completedQuestIds: readonly string[];
  notice: string | null;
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
}: QuestJournalProps) {
  const completedCount = quests.filter(
    (quest) => getQuestStatus(quest, completedQuestIds) === "completed"
  ).length;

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
        {completedCount} of {quests.length} quests complete. Rewards are relics
        and learning milestones; existing gameplay actions remain the only XP
        source.
      </p>
      {notice && (
        <p role="status" style={{ color: "#9b1c1c" }}>
          {notice}
        </p>
      )}
      <ol style={{ display: "grid", gap: 8, paddingLeft: 24 }}>
        {quests.map((quest) => {
          const status = getQuestStatus(quest, completedQuestIds);
          const unmet = getUnmetPrerequisites(quest, completedQuestIds);
          const prerequisiteTitles = unmet
            .map((id) => quests.find((candidate) => candidate.id === id)?.title)
            .filter((title): title is string => Boolean(title));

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
                  Unlocks after: {prerequisiteTitles.join(", ")}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
