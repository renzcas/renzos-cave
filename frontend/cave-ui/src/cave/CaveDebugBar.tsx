import React from "react";
import {
  CAVE_CHAMBERS,
  type CaveCharacterId,
  type CaveWorldState,
  type WaveBand,
} from "./chamberState";

const WAVE_BANDS: WaveBand[] = [
  "d-wave",
  "theta-wave",
  "alpha-wave",
  "beta-wave",
  "gamma-wave",
  "z-wave",
];

const CHARACTERS: CaveCharacterId[] = [
  "trog",
  "croman",
  "achilles",
  "odysseus",
  "aeneas",
];

interface CaveDebugBarProps {
  state: CaveWorldState;
  onChange: (updater: (prev: CaveWorldState) => CaveWorldState) => void;
}

function clamp100(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export const CaveDebugBar: React.FC<CaveDebugBarProps> = ({ state, onChange }) => {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "12px",
        alignItems: "center",
        padding: "10px 12px",
        background: "#111622",
        borderBottom: "1px solid #263044",
        color: "#e5e7eb",
        fontSize: "12px",
      }}
    >
      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span>Character</span>
        <select
          value={state.activeCharacter}
          onChange={(e) => {
            const nextChar = e.target.value as CaveCharacterId;
            const matchingChamber = CAVE_CHAMBERS.find((c) => c.character === nextChar);
            onChange((prev) => ({
              ...prev,
              activeCharacter: nextChar,
              activeChamberId: matchingChamber ? matchingChamber.id : prev.activeChamberId,
            }));
          }}
        >
          {CHARACTERS.map((charId) => (
            <option key={charId} value={charId}>
              {charId}
            </option>
          ))}
        </select>
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span>Wave</span>
        <select
          value={state.waveBand}
          onChange={(e) => {
            const nextWave = e.target.value as WaveBand;
            onChange((prev) => ({
              ...prev,
              waveBand: nextWave,
            }));
          }}
        >
          {WAVE_BANDS.map((band) => (
            <option key={band} value={band}>
              {band}
            </option>
          ))}
        </select>
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span>Tension: {Math.round(state.tension)}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={state.tension}
          onChange={(e) => {
            const val = clamp100(Number(e.target.value));
            onChange((prev) => ({ ...prev, tension: val }));
          }}
        />
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span>Ecology: {Math.round(state.ecology)}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={state.ecology}
          onChange={(e) => {
            const val = clamp100(Number(e.target.value));
            onChange((prev) => ({ ...prev, ecology: val }));
          }}
        />
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span>Komodo: {Math.round(state.komodoAlert)}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={state.komodoAlert}
          onChange={(e) => {
            const val = clamp100(Number(e.target.value));
            onChange((prev) => ({ ...prev, komodoAlert: val }));
          }}
        />
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <input
          type="checkbox"
          checked={state.goldenBoughClaimed}
          onChange={(e) => {
            const checked = e.target.checked;
            onChange((prev) => ({
              ...prev,
              goldenBoughClaimed: checked,
            }));
          }}
        />
        <span>Golden Bough</span>
      </label>
    </div>
  );
};