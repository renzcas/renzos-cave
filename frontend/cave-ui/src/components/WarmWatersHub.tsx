import "./WarmWatersHub.css";
import glowingCavernImg from "../assets/GlowingCavern.jpg";
import cavernPassageImg from "../assets/CavernPassage.jpg";
import trogWalkImg from "../assets/trog-walk.png";
import cromanImg from "../assets/croman.webp";

export interface WarmWatersHubProps {
  activeChamberId: string;
  activeCharacter: string;
  fractalDepth: number;
  tension: number;
  ecology: number;
  chamberOptions: Array<{ id: string; title: string; character: string }>;
  onSelectChamberId: (chamberId: string) => void;
}

export default function WarmWatersHub({
  activeChamberId,
  activeCharacter,
  fractalDepth,
  tension,
  ecology,
  chamberOptions,
  onSelectChamberId,
}: WarmWatersHubProps) {
  return (
    <section aria-label="Warm Waters Hub" className="warm-waters">
      <div className="warm-waters__header">
        <div>
          <h2 className="warm-waters__title">Warm Waters Hub (v0.1 Visual)</h2>
          <p className="warm-waters__subtitle">
            Quiet sanctuary between descents — Depth {fractalDepth} · Tension {tension} · Ecology{" "}
            {ecology} · Active Guide: {activeCharacter}
          </p>
        </div>
      </div>

      <div className="warm-waters__scene">
        <article className="warm-waters__station">
          <div className="warm-waters__station-label">Steam &amp; Warm Pool</div>
          <p className="warm-waters__station-desc">
            Mineral vapor rises off still geothermal water, softening the boundary between outer
            stone and inner chambers.
          </p>
        </article>

        <article className="warm-waters__station">
          <div className="warm-waters__station-label">Lanterns &amp; TELE-TREE</div>
          <p className="warm-waters__station-desc">
            Amber lanterns line the shore while the TELE-TREE branches hold calm structural stillness.
          </p>
        </article>

        <article className="warm-waters__station">
          <div className="warm-waters__station-label">Dragon Gate</div>
          <p className="warm-waters__station-desc">
            Carved threshold framing the route into deeper cavern chambers without combat or live
            telemetry hooks.
          </p>
        </article>
      </div>

      <div className="warm-waters__media-strip">
        <div className="warm-waters__media-card">
          <img src={glowingCavernImg} alt="Glowing cavern waters and stone" />
          <div className="warm-waters__media-caption">Warm Pool &amp; Lantern Glow</div>
        </div>
        <div className="warm-waters__media-card">
          <img src={cavernPassageImg} alt="Cavern passage leading toward the Dragon Gate" />
          <div className="warm-waters__media-caption">Dragon Gate Passage</div>
        </div>
        <div className="warm-waters__media-card">
          <img src={trogWalkImg} alt="Trog explorer sprite" />
          <div className="warm-waters__media-caption">Trog — Threshold Guide</div>
        </div>
        <div className="warm-waters__media-card">
          <img src={cromanImg} alt="Croman field observer" />
          <div className="warm-waters__media-caption">Croman — Field Observer</div>
        </div>
      </div>

      <div className="warm-waters__pillars">
        <span className="warm-waters__pillars-label">Step from Warm Waters into a Chamber:</span>
        <div className="warm-waters__pillar-buttons">
          {chamberOptions.map((opt) => {
            const selected = opt.id === activeChamberId;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectChamberId(opt.id)}
                className={
                  selected ? "warm-waters__btn warm-waters__btn--active" : "warm-waters__btn"
                }
              >
                {opt.title} ({opt.character})
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
