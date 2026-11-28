import React from "react";
import "./HallOfMirrors.css";

export type HallOfMirrorsProps = {
  tension: number;
  ecology: number;
  fractalDepth: number;
  signalStrength?: number;
  coherence?: number;
  activeCharacter: string;
  activeChamberId?: string;
  lastSource?: string;
};

function clampPct(value?: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatMeterText(value?: number): string {
  const pct = clampPct(value);
  const blocks = Math.round(pct / 10);
  return `${"#".repeat(blocks)}${".".repeat(10 - blocks)} ${pct}%`;
}

export const HallOfMirrors: React.FC<HallOfMirrorsProps> = ({
  tension,
  ecology,
  fractalDepth,
  signalStrength,
  coherence,
  activeCharacter,
  activeChamberId,
  lastSource,
}) => {
  const safeTension = clampPct(tension);
  const safeEcology = clampPct(ecology);
  const safeSignal = clampPct(signalStrength);
  const safeCoherence = clampPct(coherence);

  return (
    <section className="hall" aria-label="Hall of Mirrors">
      <div className="hall-header">
        <h3>Hall of Mirrors</h3>
        <span className="hall-character">Entity: {activeCharacter}</span>
      </div>

      <div className="hall-grid">
        <div className="mirror">
          <div className="mirror-label">Mirror of Conflict (Tension)</div>
          <div className="mirror-bar-track" aria-hidden="true">
            <div
              className="mirror-bar-fill mirror-bar-fill--tension"
              style={{ width: `${safeTension}%` }}
            />
          </div>
          <code className="mirror-value">{formatMeterText(safeTension)}</code>
        </div>

        <div className="mirror">
          <div className="mirror-label">Mirror of Balance (Ecology)</div>
          <div className="mirror-bar-track" aria-hidden="true">
            <div
              className="mirror-bar-fill mirror-bar-fill--ecology"
              style={{ width: `${safeEcology}%` }}
            />
          </div>
          <code className="mirror-value">{formatMeterText(safeEcology)}</code>
        </div>

        <div className="mirror">
          <div className="mirror-label">Mirror of Depth</div>
          <div className="mirror-depth">Level {fractalDepth}</div>
        </div>

        <div className="mirror">
          <div className="mirror-label">TELE-CELL Reflection</div>
          <div className="mirror-bar-track" aria-hidden="true">
            <div
              className="mirror-bar-fill mirror-bar-fill--signal"
              style={{ width: `${safeSignal}%` }}
            />
          </div>
          <div className="mirror-subrow">Signal: {formatMeterText(safeSignal)}</div>
          <div className="mirror-bar-track" aria-hidden="true">
            <div
              className="mirror-bar-fill mirror-bar-fill--coherence"
              style={{ width: `${safeCoherence}%` }}
            />
          </div>
          <div className="mirror-subrow">Coherence: {formatMeterText(safeCoherence)}</div>
        </div>
      </div>

      <div className="hall-footer">
        <span>Chamber: {activeChamberId ?? "unknown"}</span>
        <span> | </span>
        <span>Source: {lastSource ?? "local"}</span>
      </div>
    </section>
  );
};

export default HallOfMirrors;
