import { parse as parseYaml } from "yaml";

export type QuestImplementation = "playable" | "planned";
export type QuestStatus = "available" | "locked" | "completed" | "planned";

export interface QuestDefinition {
  id: string;
  title: string;
  region: string;
  implementation: QuestImplementation;
  objective: string;
  learning: string;
  reward: string;
  lore?: string;
  prerequisites: string[];
  completionEvent?: string;
}

export interface QuestEventResult {
  completedIds: string[];
  newlyCompleted: QuestDefinition | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredText(
  record: Record<string, unknown>,
  key: string,
  path: string
): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${path}.${key} must be a non-empty string`);
  }
  return value.trim();
}

function parseQuest(value: unknown, index: number): QuestDefinition {
  const path = `quests[${index}]`;
  if (!isRecord(value)) {
    throw new Error(`${path} must be an object`);
  }

  const implementation = requiredText(value, "implementation", path);
  if (implementation !== "playable" && implementation !== "planned") {
    throw new Error(`${path}.implementation must be "playable" or "planned"`);
  }

  const prerequisiteValue = value.prerequisites;
  if (
    !Array.isArray(prerequisiteValue) ||
    !prerequisiteValue.every(
      (prerequisite) =>
        typeof prerequisite === "string" && prerequisite.trim().length > 0
    )
  ) {
    throw new Error(`${path}.prerequisites must be an array of non-empty strings`);
  }

  const completionEvent =
    value.completionEvent === undefined
      ? undefined
      : requiredText(value, "completionEvent", path);
  const lore =
    value.lore === undefined ? undefined : requiredText(value, "lore", path);

  if (implementation === "playable" && !completionEvent) {
    throw new Error(`${path}.completionEvent is required for playable quests`);
  }
  if (implementation === "planned" && completionEvent) {
    throw new Error(`${path}.completionEvent is not allowed for planned quests`);
  }

  return {
    id: requiredText(value, "id", path),
    title: requiredText(value, "title", path),
    region: requiredText(value, "region", path),
    implementation,
    objective: requiredText(value, "objective", path),
    learning: requiredText(value, "learning", path),
    reward: requiredText(value, "reward", path),
    lore,
    prerequisites: prerequisiteValue.map((prerequisite) =>
      (prerequisite as string).trim()
    ),
    completionEvent,
  };
}

export function parseQuestCatalog(source: string): QuestDefinition[] {
  let document: unknown;
  try {
    document = parseYaml(source);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Quest YAML could not be parsed: ${detail}`);
  }

  if (!Array.isArray(document) || document.length === 0) {
    throw new Error("Quest YAML must contain a non-empty list");
  }

  const quests = document.map(parseQuest);
  const ids = new Set<string>();
  const events = new Set<string>();

  for (const quest of quests) {
    if (ids.has(quest.id)) {
      throw new Error(`Duplicate quest id: ${quest.id}`);
    }
    ids.add(quest.id);

    if (quest.prerequisites.includes(quest.id)) {
      throw new Error(`Quest ${quest.id} cannot require itself`);
    }
    if (
      quest.prerequisites.length !== new Set(quest.prerequisites).size
    ) {
      throw new Error(`Quest ${quest.id} contains duplicate prerequisites`);
    }
    if (quest.completionEvent) {
      if (events.has(quest.completionEvent)) {
        throw new Error(`Duplicate quest completion event: ${quest.completionEvent}`);
      }
      events.add(quest.completionEvent);
    }
  }

  const byId = new Map(quests.map((quest) => [quest.id, quest]));
  for (const quest of quests) {
    for (const prerequisite of quest.prerequisites) {
      if (!byId.has(prerequisite)) {
        throw new Error(
          `Quest ${quest.id} references unknown prerequisite ${prerequisite}`
        );
      }
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (questId: string): void => {
    if (visiting.has(questId)) {
      throw new Error(`Quest prerequisite cycle includes ${questId}`);
    }
    if (visited.has(questId)) return;

    visiting.add(questId);
    for (const prerequisite of byId.get(questId)?.prerequisites ?? []) {
      visit(prerequisite);
    }
    visiting.delete(questId);
    visited.add(questId);
  };

  for (const quest of quests) {
    visit(quest.id);
  }

  return quests;
}

export function getQuestStatus(
  quest: QuestDefinition,
  completedIds: readonly string[]
): QuestStatus {
  if (completedIds.includes(quest.id)) return "completed";
  if (quest.implementation === "planned") return "planned";
  return quest.prerequisites.every((id) => completedIds.includes(id))
    ? "available"
    : "locked";
}

export function getUnmetPrerequisites(
  quest: QuestDefinition,
  completedIds: readonly string[]
): string[] {
  return quest.prerequisites.filter((id) => !completedIds.includes(id));
}

export function completeQuestForEvent(
  quests: readonly QuestDefinition[],
  completedIds: readonly string[],
  event: string
): QuestEventResult {
  const quest = quests.find((candidate) => candidate.completionEvent === event);
  if (!quest || getQuestStatus(quest, completedIds) !== "available") {
    return { completedIds: [...completedIds], newlyCompleted: null };
  }

  return {
    completedIds: [...completedIds, quest.id],
    newlyCompleted: quest,
  };
}
