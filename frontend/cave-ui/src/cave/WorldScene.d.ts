import type { CaveWorldState } from "./chamberState";
import type { Phase1State } from "./phase1Cave";

export class CaveWorldScene {
  constructor(
    containerEl: HTMLElement,
    initialState?: CaveWorldState,
    initialPhase1State?: Phase1State
  );
  applyState(state: CaveWorldState): Promise<void> | void;
  setPhase1State(state: Phase1State): void;
  setOnInteract(
    callback:
      | ((
          target: "golden-bough" | "cave-entrance" | "shadow-wall" | "tele-tree"
        ) => void)
      | undefined
  ): void;
  setOnPromptChange(callback: ((prompt: string) => void) | undefined): void;
  dispose(): void;
}
