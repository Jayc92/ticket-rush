import { useMemo } from 'react';
import type { ActionOutcome, GameState, LevelDefinition } from '../game/types';
import type { PressureTier } from '../game/pressure';

interface VenueSceneProps {
  state: GameState;
  level: LevelDefinition;
  tier: PressureTier;
  /** Recent action outcome — drives a brief reaction flash on the scene. */
  feedback: ActionOutcome | null;
}

/**
 * The space between the fan card and the lane buttons — a CSS+SVG
 * queue scene with rails, a scanner gate, and small silhouettes of the
 * fans waiting in line. Presentation only; it reads pressure + fans
 * remaining and does not expose any future scenario data.
 *
 * Brief reaction states (driven by `feedback`):
 *  - correct: gate beam sweeps mint, one queued silhouette clears
 *  - wrong:   beam flashes coral, silhouettes stall
 *  - timeout: beam flashes amber, queue pulses forward
 */
export function VenueScene({
  state,
  level,
  tier,
  feedback,
}: VenueSceneProps): React.JSX.Element {
  const fansLeft = Math.max(0, level.fansToProcess - state.fansProcessed);

  // Number of silhouettes scales with pressure tier and fans remaining.
  // Cap at 7 so the scene never feels crowded.
  const queueLength = useMemo(() => {
    const base =
      tier === 'critical' ? 7 : tier === 'rush' ? 6 : tier === 'building' ? 4 : 3;
    return Math.max(2, Math.min(base, fansLeft));
  }, [tier, fansLeft]);

  // On 'correct', visually shorten the queue by one silhouette for the
  // duration of the feedback window — sells the "one fan cleared" feel.
  const renderedQueue =
    feedback === 'correct' ? Math.max(1, queueLength - 1) : queueLength;

  // Deterministic small horizontal jitter per silhouette so the line doesn't
  // look perfectly uniform but stays stable between renders.
  const jitter = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const seed = Math.sin(i * 11.37) * 1000;
        return ((seed - Math.floor(seed)) - 0.5) * 4;
      }),
    [],
  );

  const reactionClass = feedback ? `venue-scene-react-${feedback}` : '';

  return (
    <div
      className={`venue-scene venue-scene-${tier} ${reactionClass}`}
      aria-hidden="true"
    >
      {/* Backdrop wash with a soft horizon and floor reflection. */}
      <div className="venue-floor" />

      <svg
        className="venue-svg"
        viewBox="0 0 200 110"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        {/* Velvet rope rails — two converging columns guide the eye to the gate. */}
        <g className="venue-rails">
          <path d="M 14 108 Q 50 80 80 50" />
          <path d="M 186 108 Q 150 80 120 50" />
          {/* stanchions */}
          {[1, 2, 3].map((n) => {
            const t = n / 4;
            const lx = 14 + (80 - 14) * t * 0.85;
            const ly = 108 - (108 - 50) * t * 0.85;
            const rx = 186 - (186 - 120) * t * 0.85;
            const ry = 108 - (108 - 50) * t * 0.85;
            return (
              <g key={n}>
                <circle className="venue-stanchion" cx={lx} cy={ly} r="1.4" />
                <circle className="venue-stanchion" cx={rx} cy={ry} r="1.4" />
              </g>
            );
          })}
        </g>

        {/* Scanner gate at the top of the perspective — two posts + reader bar. */}
        <g className="venue-gate">
          <rect className="venue-gate-post" x="80" y="42" width="3" height="14" rx="1.2" />
          <rect className="venue-gate-post" x="117" y="42" width="3" height="14" rx="1.2" />
          <rect
            className="venue-gate-arch"
            x="80"
            y="40"
            width="40"
            height="3"
            rx="1.2"
          />
          <rect className="venue-gate-reader" x="96" y="46" width="8" height="3.5" rx="0.6" />
          {/* Scanner laser beam pulse */}
          <line
            className="venue-gate-beam"
            x1="80"
            y1="48"
            x2="120"
            y2="48"
          />
        </g>

        {/* Queued fan silhouettes — head + shoulders, arranged from back of line forward.
            Two parallel queues (left & right rail) feed the gate. Positions are
            clamped inside the viewBox so silhouettes never look accidentally
            clipped; the horizontal fade mask on `.venue-svg` softens anything
            that lands near an edge. */}
        <g className="venue-queue">
          {Array.from({ length: renderedQueue }).map((_, i) => {
            // Newer fans render toward the back/top, getting smaller.
            const t = (i + 1) / (renderedQueue + 1);
            const scale = 0.45 + (1 - t) * 0.55;
            // Alternate sides so the line zig-zags from both rails toward the gate.
            const side = i % 2 === 0 ? -1 : 1;
            const lateral = side * (10 + (1 - t) * 42);
            const rawX = 100 + jitter[i] + lateral;
            // Clamp so head+shoulders (~5px half-width scaled) stay inside 0..200.
            const halfWidth = 6 * scale;
            const x = Math.max(halfWidth + 6, Math.min(200 - halfWidth - 6, rawX));
            const y = 95 - (95 - 62) * t;
            return (
              <g
                key={i}
                className="venue-fan"
                transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(2)})`}
                style={{ animationDelay: `${(i * 0.27).toFixed(2)}s` }}
              >
                <circle r="3" cy="-3.2" />
                <path d="M -4.2 4 Q 0 -2 4.2 4 L 4.2 6 L -4.2 6 Z" />
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
