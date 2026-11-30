import { useCallback, useEffect, useState } from "react";
import {
  createInitialShadowWallState,
  INITIAL_PLAYER_POS,
} from "./shadowWallData";
import {
  ChamberState,
  PlayerPos,
  SaveSlotId,
  SlotPayload,
} from "./shadowWall.types";

const STORAGE_PREFIX = "renzoverse_shadow_wall_v2_";

function getSlotKey(slot: SaveSlotId): string {
  return `${STORAGE_PREFIX}${slot}`;
}

function readSlot(slot: SaveSlotId): {
  state: ChamberState;
  player: PlayerPos;
  savedAt: string | null;
} {
  try {
    const raw = window.localStorage.getItem(getSlotKey(slot));
    if (!raw) {
      return {
        state: createInitialShadowWallState(),
        player: { ...INITIAL_PLAYER_POS },
        savedAt: null,
      };
    }
    const parsed = JSON.parse(raw) as SlotPayload;
    if (!parsed?.state || !parsed?.player) {
      return {
        state: createInitialShadowWallState(),
        player: { ...INITIAL_PLAYER_POS },
        savedAt: null,
      };
    }
    return {
      state: parsed.state,
      player: parsed.player,
      savedAt: parsed.savedAt ?? null,
    };
  } catch {
    return {
      state: createInitialShadowWallState(),
      player: { ...INITIAL_PLAYER_POS },
      savedAt: null,
    };
  }
}

function writeSlot(
  slot: SaveSlotId,
  state: ChamberState,
  player: PlayerPos
): string {
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const payload: SlotPayload = { state, player, savedAt: timestamp };
  try {
    window.localStorage.setItem(getSlotKey(slot), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
  return timestamp;
}

interface UseShadowWallSaveSlotsParams {
  state: ChamberState;
  player: PlayerPos;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerPos>>;
  onLoadSlotState: (nextState: ChamberState, notice: string) => void;
  onResetState: () => void;
}

export function useShadowWallSaveSlots({
  state,
  player,
  setPlayer,
  onLoadSlotState,
  onResetState,
}: UseShadowWallSaveSlotsParams) {
  const [activeSlot, setActiveSlot] = useState<SaveSlotId>("slot-1");
  const [slotTimestamps, setSlotTimestamps] = useState<
    Record<SaveSlotId, string | null>
  >(() => ({
    "slot-1": readSlot("slot-1").savedAt,
    "slot-2": readSlot("slot-2").savedAt,
    "slot-3": readSlot("slot-3").savedAt,
  }));
  const [statusBanner, setStatusBanner] = useState<string>(() => {
    const initial = readSlot("slot-1").savedAt;
    return initial ? `Loaded Slot 1 (${initial})` : "New run in Slot 1";
  });

  // Auto-save whenever chamber state or player coordinates change
  useEffect(() => {
    const ts = writeSlot(activeSlot, state, player);
    setSlotTimestamps((prev) => ({ ...prev, [activeSlot]: ts }));
  }, [activeSlot, state, player]);

  const selectSlot = useCallback(
    (nextSlot: SaveSlotId) => {
      if (nextSlot === activeSlot) return;
      writeSlot(activeSlot, state, player);
      const loaded = readSlot(nextSlot);
      setActiveSlot(nextSlot);
      setPlayer(loaded.player);
      setSlotTimestamps((prev) => ({ ...prev, [nextSlot]: loaded.savedAt }));
      setStatusBanner(
        loaded.savedAt
          ? `Switched to ${nextSlot} (saved ${loaded.savedAt})`
          : `Switched to ${nextSlot} (fresh)`
      );
      onLoadSlotState(loaded.state, `Loaded ${nextSlot.toUpperCase()}.`);
    },
    [activeSlot, state, player, setPlayer, onLoadSlotState]
  );

  const saveNow = useCallback(() => {
    const ts = writeSlot(activeSlot, state, player);
    setSlotTimestamps((prev) => ({ ...prev, [activeSlot]: ts }));
    setStatusBanner(`Saved ${activeSlot} at ${ts}`);
  }, [activeSlot, state, player]);

  const resetCurrentSlot = useCallback(() => {
    const freshState = createInitialShadowWallState();
    const freshPlayer = { ...INITIAL_PLAYER_POS };
    setPlayer(freshPlayer);
    onResetState();
    const ts = writeSlot(activeSlot, freshState, freshPlayer);
    setSlotTimestamps((prev) => ({ ...prev, [activeSlot]: ts }));
    setStatusBanner(`Reset ${activeSlot}`);
  }, [activeSlot, setPlayer, onResetState]);

  return {
    activeSlot,
    slotTimestamps,
    statusBanner,
    selectSlot,
    saveNow,
    resetCurrentSlot,
  };
}