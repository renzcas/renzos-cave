import type { CaveWorldState } from "./chamberState";

export class CaveWorldScene {
  constructor(containerEl: HTMLElement, initialState?: CaveWorldState);
  applyState(state: CaveWorldState): Promise<void> | void;
  dispose(): void;
}
