import { CABINS, formatEur } from '@veyra/shared';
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

/** Abstract cabin plan — each cabin's floor plate scaled to its real area. */
function CabinPlan({ area, guests, accent }: { area: number; guests: number; accent: boolean }) {
  const size = 40 + area * 3.2;
  return (
    <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
      <circle cx="80" cy="80" r="72" fill="none" stroke="rgb(236 230 218 / 0.08)" />
      <rect
        x={80 - size / 2}
        y={80 - size / 2}
        width={size}
        height={size}
        rx="14"
        fill="rgb(236 230 218 / 0.03)"
        stroke={accent ? 'rgb(228 185 127 / 0.7)' : 'rgb(236 230 218 / 0.35)'}
      />
      {/* Window */}
      <path
        d={`M${80 - size / 4} ${80 - size / 2} h${size / 2}`}
        stroke="#7fb2ff"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {Array.from({ length: guests }).map((_, i) => (
        <circle
          key={i}
          cx={80 - ((guests - 1) * 9) / 2 + i * 9}
          cy={80 + size / 6}
          r="2.5"
          fill="rgb(236 230 218 / 0.7)"
        />
      ))}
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
              <RevealWords text="Eight suites." />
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
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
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
                    <div className="mx-auto my-6 aspect-square w-40 transition-transform duration-700 ease-out-expo group-hover:scale-105">
                      <CabinPlan area={c.areaM2} guests={c.maxGuests} accent={i === 2} />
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
              <ul className="grid gap-px overflow-hidden rounded-3xl border hairline bg-line sm:grid-cols-2">
                {(tab === 'Views' ? VIEWS : EXPERIENCES).map((item, i) => (
                  <li key={item.k} className="flex gap-5 bg-void p-7 sm:p-9">
                    <span className="font-mono text-[11px] text-sun">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <h3 className="text-lg tracking-[-0.01em] text-ivory">{item.k}</h3>
                      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-mist">{item.v}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
