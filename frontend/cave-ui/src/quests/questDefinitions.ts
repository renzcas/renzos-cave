import questSource from "./quests.yaml?raw";
import { parseQuestCatalog } from "./questCatalog";

export const quests = parseQuestCatalog(questSource);
