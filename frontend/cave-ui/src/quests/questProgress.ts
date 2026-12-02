import type { QuestDefinition } from "./questCatalog";

const STORAGE_KEY = "renzos-cave.quest-progress.v1";

export interface QuestProgressStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface QuestProgressState {
  completedQuestIds: string[];
  notice: string | null;
}

export function parseQuestProgress(
  value: unknown,
  quests: readonly QuestDefinition[]
): QuestProgressState {
  if (!Array.isArray(value) || !value.every((id) => typeof id === "string")) {
    return {
      completedQuestIds: [],
      notice: "Saved quest progress has an invalid format and was not loaded.",
    };
  }

  const storedIds = new Set(value);
  const completedIds = new Set<string>();
  let skippedProgress = value.length !== storedIds.size;

  for (const quest of quests) {
    if (!storedIds.has(quest.id)) continue;
    if (
      quest.implementation !== "playable" ||
      quest.prerequisites.some((id) => !completedIds.has(id))
    ) {
      skippedProgress = true;
      continue;
    }
    completedIds.add(quest.id);
  }

  const knownIds = new Set(quests.map((quest) => quest.id));
  if (value.some((id) => !knownIds.has(id))) {
    skippedProgress = true;
  }
  return {
    completedQuestIds: [...completedIds],
    notice: skippedProgress
      ? "Invalid or out-of-order saved quests were skipped; valid progress was loaded."
      : null,
  };
}

export function getQuestProgressStorage(): QuestProgressStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadQuestProgress(
  storage: QuestProgressStorage | null,
  quests: readonly QuestDefinition[]
): QuestProgressState {
  if (!storage) {
    return {
      completedQuestIds: [],
      notice: "Browser storage is unavailable; quest progress will not persist.",
    };
  }

  try {
    const serialized = storage.getItem(STORAGE_KEY);
    if (serialized === null) {
      return { completedQuestIds: [], notice: null };
    }

    return parseQuestProgress(JSON.parse(serialized), quests);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return {
      completedQuestIds: [],
      notice: `Quest progress could not be loaded: ${detail}`,
    };
  }
}

export function saveQuestProgress(
  storage: QuestProgressStorage | null,
  completedQuestIds: readonly string[]
): string | null {
  if (!storage) {
    return "Browser storage is unavailable; quest progress will not persist.";
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(completedQuestIds));
    return null;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return `Quest progress could not be saved: ${detail}`;
  }
}
