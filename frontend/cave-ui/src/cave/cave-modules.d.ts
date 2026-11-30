import type { CaveWorldState } from "./chamberState";

declare module "./WorldScene" {
  export class CaveWorldScene {
    constructor(container: HTMLElement, initialState?: Partial<CaveWorldState>);
    applyState(nextState: Partial<CaveWorldState>): Promise<void>;
    dispose(): void;
  }
}

declare module "./CaveCharacters" {
  export class CaveCharactersRig {
    constructor(parent: unknown, initialState?: Partial<CaveWorldState>);
    applyState(nextState: Partial<CaveWorldState>): Promise<void>;
    update(elapsed: number): void;
    dispose(): void;
  }
}
