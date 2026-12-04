import { EASE } from '../design/motion';
import { CABINS, formatEur, type CabinId } from '@veyra/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { cn } from '../lib/cn';
import { Reveal, RevealWords } from '../ui/Reveal';

const TABS = ['Cabins', 'Views', 'Experiences'] as const;
type Tab = (typeof TABS)[number];

const VIEWS = [
  { k: 'Terminator line', v: 'Watch day turn into night in a single sweep across a continent.' },
  { k: 'Aurora belts', v: 'Green curtains under your feet on every high-latitude pass.' },
  { k: 'Cities at night', v: 'Gold filaments tracing coastlines and rivers, 408 km below.' },
  { k: 'The thin blue line', v: 'All of the atmosphere you have ever breathed, seen edge-on.' },
];

const EXPERIENCES = [
  { k: 'The Cupola', v: 'A seven-window observation dome with room for four. Book an hour, or the whole night pass.' },
  { k: 'Zero-g dining', v: 'A tasting menu designed for orbit — taste changes up here, so the chef cooks for it.' },
  { k: 'Tethered EVA', v: 'Apogee guests step outside with a mission specialist. Forty minutes, one tether, no glass.' },
  { k: 'Earth hours', v: 'Live sessions with our flight crew as you cross places you know. Ask anything.' },
];

/** Floor-plan furniture, in metres from the cabin's top-left corner (top wall = Earth-facing window). */
interface PlanSpec {
  w: number;
  d: number;
  window: [number, number]; // start, length along the top wall
  berths: [number, number, number, number][]; // x, y, w, h
  hygiene?: [number, number, number, number];
  lounge?: [number, number, number, number];
  cupola?: number; // centre x on the window wall
}

const PLANS: Record<CabinId, PlanSpec> = {
  meridian: { w: 3.6, d: 2.5, window: [1.5, 0.6], berths: [[0.3, 1.4, 1.9, 0.8]] },
  aurora: {
    w: 5,
    d: 2.8,
    window: [0.7, 3.6],
    berths: [
      [0.3, 1.7, 1.9, 0.8],
      [2.4, 1.7, 1.9, 0.8],
    ],
    hygiene: [4.25, 0.3, 0.6, 1.0],
  },
  solstice: {
    w: 6.6,
    d: 3.34,
    window: [0.6, 3.2],
    berths: [
      [0.3, 1.2, 0.8, 1.9],
      [1.3, 1.2, 0.8, 1.9],
      [2.3, 1.2, 0.8, 1.9],
      [3.3, 1.2, 0.8, 1.9],
    ],
    hygiene: [4.4, 2.15, 0.8, 0.95],
    lounge: [4.4, 0.9, 1.9, 1.0],
    cupola: 5.35,
  },
};

const S = 34; // SVG units per metre: the same scale on every card, so sizes compare honestly

/** Top-down floor plan, drawn to a shared scale. */
function CabinPlan({ id, accent }: { id: CabinId; accent: boolean }) {
  const p = PLANS[id];
  const ox = (260 - p.w * S) / 2;
  const oy = 34;
  const X = (m: number) => ox + m * S;
  const Y = (m: number) => oy + m * S;
  const wall = accent ? 'rgb(228 185 127 / 0.75)' : 'rgb(236 230 218 / 0.45)';
  const fill = 'rgb(236 230 218 / 0.06)';
  const ink = 'rgb(236 230 218 / 0.5)';
  const label = 'fill-[rgb(236_230_218/0.45)] font-mono text-[8px] tracking-[0.14em]';
  return (
    <svg viewBox="0 0 260 172" className="h-auto w-full" role="img" aria-label={`Floor plan, ${p.w} by ${p.d} metres`}>
      {/* Floor and walls */}
      <rect x={X(0)} y={Y(0)} width={p.w * S} height={p.d * S} rx="6" fill="rgb(236 230 218 / 0.025)" stroke={wall} strokeWidth="1.25" />
      {/* Door on the right wall */}
      <line x1={X(p.w)} x2={X(p.w)} y1={Y(p.d - 0.95)} y2={Y(p.d - 0.15)} stroke="var(--color-void)" strokeWidth="3" />
      <path d={`M${X(p.w)} ${Y(p.d - 0.95)} a${0.8 * S} ${0.8 * S} 0 0 0 ${-0.8 * S} ${0.8 * S}`} fill="none" stroke={ink} strokeWidth="0.75" strokeDasharray="2 2" />

      {/* Earth-facing window */}
      <line x1={X(p.window[0])} x2={X(p.window[0] + p.window[1])} y1={Y(0)} y2={Y(0)} stroke="var(--color-atmo)" strokeWidth="3.5" strokeLinecap="round" />
      <text x={X(p.window[0] + p.window[1] / 2)} y={Y(0) - 9} textAnchor="middle" className="fill-[rgb(127_178_255/0.8)] font-mono text-[8px] tracking-[0.14em]">
        {p.window[1] >= 2 ? 'PANORAMIC WINDOW' : 'EARTH PORT'}
      </text>
      {p.cupola !== undefined && (
        <>
          <path d={`M${X(p.cupola - 0.55)} ${Y(0)} a${0.55 * S} ${0.55 * S} 0 0 1 ${1.1 * S} 0`} fill="rgb(127 178 255 / 0.12)" stroke="var(--color-atmo)" strokeWidth="1.25" />
          <text x={X(p.cupola)} y={Y(0) - 24} textAnchor="middle" className="fill-[rgb(127_178_255/0.8)] font-mono text-[8px] tracking-[0.14em]">
            CUPOLA
          </text>
        </>
      )}

      {/* Berths: one per guest, with a pillow end */}
      {p.berths.map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={X(x)} y={Y(y)} width={w * S} height={h * S} rx="4" fill={fill} stroke={ink} strokeWidth="0.9" />
          {w > h ? (
            <rect x={X(x) + 3} y={Y(y) + 3} width={0.35 * S} height={h * S - 6} rx="2.5" fill="rgb(236 230 218 / 0.16)" />
          ) : (
            <rect x={X(x) + 3} y={Y(y) + 3} width={w * S - 6} height={0.35 * S} rx="2.5" fill="rgb(236 230 218 / 0.16)" />
          )}
        </g>
      ))}
      {p.hygiene && (
        <g>
          <rect x={X(p.hygiene[0])} y={Y(p.hygiene[1])} width={p.hygiene[2] * S} height={p.hygiene[3] * S} rx="4" fill={fill} stroke={ink} strokeWidth="0.9" strokeDasharray="3 2" />
          <text x={X(p.hygiene[0] + p.hygiene[2] / 2)} y={Y(p.hygiene[1] + p.hygiene[3] / 2) + 3} textAnchor="middle" className={label}>
            WC
          </text>
        </g>
      )}
      {p.lounge && (
        <g>
          <rect x={X(p.lounge[0])} y={Y(p.lounge[1])} width={p.lounge[2] * S} height={p.lounge[3] * S} rx="14" fill={fill} stroke={ink} strokeWidth="0.9" />
          <text x={X(p.lounge[0] + p.lounge[2] / 2)} y={Y(p.lounge[1] + p.lounge[3] / 2) + 3} textAnchor="middle" className={label}>
            LOUNGE
          </text>
        </g>
      )}

      {/* Scale bar */}
      <g transform={`translate(14 ${Y(p.d) + 18})`}>
        <line x1="0" x2={S} y1="0" y2="0" stroke={ink} />
        <line x1="0" x2="0" y1="-3" y2="3" stroke={ink} />
        <line x1={S} x2={S} y1="-3" y2="3" stroke={ink} />
        <text x={S + 6} y="3" className={label}>
          1 M
        </text>
      </g>
      <text x="246" y={Y(p.d) + 21} textAnchor="end" className={label}>
        {p.w} × {p.d} M
      </text>
    </svg>
  );
}

export function Station() {
  const [tab, setTab] = useState<Tab>('Cabins');

  return (
    <section id="station" aria-labelledby="station-title" className="relative border-t hairline py-28 sm:py-40">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
          <div>
            <Reveal>
              <p className="eyebrow">Veyra Station</p>
            </Reveal>
            <h2 id="station-title" className="display mt-5 text-[clamp(2.6rem,6.4vw,5.6rem)]">
              <RevealWords text="Eight cabins." />
              <br />
              <RevealWords text="One window" delay={0.15} className="text-mist" />{' '}
              <RevealWords text="on the world." delay={0.3} className="italic text-sun-soft" />
            </h2>
          </div>
          <Reveal delay={0.2}>
            <p className="max-w-md text-[15px] leading-relaxed text-mist sm:text-base">
              The station is small on purpose. Fourteen guests and six crew, a single habitation ring, and every
              cabin designed around the one thing you came for.
            </p>
          </Reveal>
        </div>

        <div role="tablist" aria-label="Station" className="mt-16 flex gap-1 border-b hairline">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls={`panel-${t}`}
              onClick={() => setTab(t)}
              className={cn(
                'relative px-4 py-3 text-sm transition-colors duration-300',
                tab === t ? 'text-ivory' : 'text-dim hover:text-mist',
              )}
            >
              {t}
              {tab === t && (
                <motion.span layoutId="station-tab" className="absolute inset-x-2 -bottom-px h-px bg-sun" transition={{ type: 'spring', stiffness: 400, damping: 36 }} />
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-10"
          >
            {tab === 'Cabins' && (
              <ul className="grid gap-4 md:grid-cols-3">
                {CABINS.map((c, i) => (
                  <li
                    key={c.id}
                    className="group relative flex flex-col overflow-hidden rounded-3xl border hairline bg-night p-6 transition-colors duration-500 hover:border-line-strong"
                  >
                    <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-atmo/10 blur-3xl transition-opacity duration-700 group-hover:opacity-100 md:opacity-0" />
                    <div className="flex items-baseline justify-between">
                      <h3 className="display text-4xl">{c.name}</h3>
                      <span className="font-mono text-[11px] text-dim">
                        {c.areaM2} m² · {c.maxGuests} {c.maxGuests === 1 ? 'guest' : 'guests'}
                      </span>
                    </div>
                    <div className="my-6 rounded-2xl border hairline bg-void/60 px-3 pb-2 pt-3">
                      <CabinPlan id={c.id} accent={i === 2} />
                    </div>
                    <p className="text-[15px] leading-relaxed text-mist">{c.description}</p>
                    <ul className="mt-5 flex flex-wrap gap-1.5">
                      {c.features.map((f) => (
                        <li key={f} className="rounded-full border hairline px-2.5 py-1 text-[12px] text-mist">
                          {f}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-auto pt-6 font-mono text-[12px] text-dim">
                      {c.supplementEur === 0 ? 'Included in every tier' : `+ ${formatEur(c.supplementEur)} per stay`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {tab !== 'Cabins' && (
              <>
                <p className="mb-6 max-w-xl text-[15px] leading-relaxed text-mist">
                  {tab === 'Views'
                    ? 'What you will see from your window. Each one comes round several times a day, every ninety-two minutes.'
                    : 'Included in your stay unless noted. Book times with the crew once you are aboard.'}
                </p>
                <ul className="grid gap-4 sm:grid-cols-2">
                  {(tab === 'Views' ? VIEWS : EXPERIENCES).map((item, i) => (
                    <li key={item.k} className="flex flex-col rounded-3xl border hairline bg-night p-7 sm:p-8">
                      <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.16em] text-sun">
                        <span>{String(i + 1).padStart(2, '0')}</span>
                        <span className="h-px flex-1 bg-line-strong" />
                      </div>
                      <h3 className="display mt-6 text-[2rem] leading-none">{item.k}</h3>
                      <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-mist">{item.v}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
