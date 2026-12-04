import { EASE } from '../design/motion';
import { TIERS, formatEur, type TierId } from '@veyra/shared';
import { motion } from 'framer-motion';
import { cn } from '../lib/cn';
import { useReserve } from '../lib/reserve-context';
import { Arrow, Button } from '../ui/Button';
import { Reveal, RevealWords } from '../ui/Reveal';

const FEATURED: TierId = 'zenith';

export function Tiers() {
  const { openReserve } = useReserve();
  return (
    <section id="missions" aria-labelledby="missions-title" className="relative border-t hairline py-28 sm:py-40">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="text-center">
          <Reveal>
            <p className="eyebrow">Mission tiers</p>
          </Reveal>
          <h2 id="missions-title" className="display mx-auto mt-5 max-w-[18ch] text-[clamp(2.6rem,6.4vw,5.6rem)]">
            <RevealWords text="Three ways" /> <RevealWords text="to go up." delay={0.15} className="italic text-sun-soft" />
          </h2>
          <Reveal delay={0.2}>
            <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-mist">
              Every tier includes launch, seven nights aboard, return and the full pre-flight programme. A 10%
              refundable deposit holds your seat.
            </p>
          </Reveal>
        </div>

        <ul className="mt-16 grid gap-4 lg:grid-cols-3">
          {TIERS.map((t, i) => {
            const featured = t.id === FEATURED;
            return (
              <motion.li
                key={t.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '0px 0px -10% 0px' }}
                transition={{ duration: 1, ease: EASE, delay: i * 0.1 }}
                className={cn(
                  'relative flex flex-col rounded-[28px] border p-7 sm:p-8',
                  featured
                    ? 'border-sun/40 bg-[linear-gradient(180deg,rgb(228_185_127/0.09),rgb(228_185_127/0.01)_60%)] shadow-[0_30px_80px_-40px_rgb(228_185_127/0.45)]'
                    : 'hairline bg-night',
                )}
              >
                {featured && (
                  <span className="absolute -top-3 left-7 rounded-full bg-sun px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-void">
                    MOST CHOSEN
                  </span>
                )}
                <div className="flex items-baseline justify-between">
                  <h3 className="display text-[2.6rem]">{t.name}</h3>
                  <span className="font-mono text-[11px] text-dim">{t.nights} nights</span>
                </div>
                <p className="mt-2 text-[15px] text-mist">{t.tagline}</p>
                <p className="mt-8 flex items-baseline gap-2">
                  <span className="text-[2rem] font-medium tracking-[-0.03em] tabular-nums">{formatEur(t.pricePerGuestEur)}</span>
                  <span className="text-[13px] text-dim">per guest</span>
                </p>
                <ul className="mt-8 flex flex-col gap-3 border-t hairline pt-6">
                  {t.highlights.map((h) => (
                    <li key={h} className="flex gap-3 text-[15px] text-mist">
                      <svg viewBox="0 0 16 16" className="mt-1 size-3.5 shrink-0 text-sun" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-10">
                  <Button
                    variant={featured ? 'primary' : 'ghost'}
                    className="w-full"
                    onClick={() => openReserve(t.id)}
                    aria-label={`Reserve the ${t.name} tier`}
                  >
                    Reserve {t.name} <Arrow />
                  </Button>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
