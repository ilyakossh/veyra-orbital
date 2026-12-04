import { EASE } from '../design/motion';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { useReserve } from '../lib/reserve-context';
import { Arrow, Button } from '../ui/Button';
import { Countdown } from '../ui/Countdown';
import { Starfield } from '../ui/Starfield';

const ease = EASE;

const stats = [
  { k: 'Altitude', v: '408 km' },
  { k: 'Sunrises', v: '16 a day' },
  { k: 'Guests', v: '14 per mission' },
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { openReserve } = useReserve();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  const planetY = useTransform(scrollYProgress, [0, 1], ['0%', '-18%']);
  const planetScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const starsY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  return (
    <section
      id="top"
      ref={ref}
      aria-labelledby="hero-title"
      className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <motion.div style={{ y: starsY }} className="absolute inset-0 -z-20">
        <Starfield />
      </motion.div>

      {/* Planet limb + sunrise. Pure CSS: paints in the first frame, costs nothing on mobile. */}
      <motion.div aria-hidden style={{ y: planetY, scale: planetScale }} className="absolute inset-x-0 bottom-0 -z-10 h-full">
        <motion.div
          initial={{ opacity: 0, y: 80 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 2.4, ease }}
          className="absolute left-1/2 top-[72%] aspect-square w-[280vw] -translate-x-1/2 rounded-full sm:top-[68%] sm:w-[200vw] lg:w-[170vw]"
          style={{
            background:
              'radial-gradient(closest-side, #070b14 0%, #08101e 90%, #0c1830 97.5%, #24477f 99.4%, #8fb8ff 99.85%, #e4efff 100%)',
            boxShadow:
              '0 -2px 18px 2px rgb(127 178 255 / 0.55), 0 -30px 120px 30px rgb(80 130 220 / 0.22), 0 -120px 260px 80px rgb(60 100 200 / 0.12)',
          }}
        />
        {/* Sunrise flare on the limb */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.2 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 2.8, ease, delay: 0.6 }}
          className="absolute left-1/2 top-[72%] h-40 w-[70vw] -translate-x-1/2 -translate-y-1/2 sm:top-[68%]"
          style={{
            background:
              'radial-gradient(50% 50% at 50% 50%, rgb(255 236 205 / 0.95) 0%, rgb(243 215 172 / 0.5) 12%, rgb(228 185 127 / 0.18) 34%, transparent 70%)',
            filter: 'blur(6px)',
          }}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.2, ease, delay: 1.1 }}
          className="absolute left-1/2 top-[72%] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white sm:top-[68%]"
          style={{ boxShadow: '0 0 30px 12px rgb(255 240 220 / 0.9), 0 0 120px 50px rgb(243 215 172 / 0.35)' }}
        />
      </motion.div>

      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="relative mx-auto flex w-full max-w-[1240px] flex-1 flex-col justify-center px-5 pb-[34vh] pt-32 sm:px-8 sm:pb-[30vh]"
      >
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease, delay: 0.2 }}
          className="eyebrow mb-6 flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span className="inline-block size-1.5 rounded-full bg-sun shadow-[0_0_12px_2px_var(--color-sun)]" />
          Veyra Station <span className="text-line-strong">/</span> Low Earth orbit
          <span className="text-line-strong">/</span> First flights March 2031
        </motion.p>

        <h1 id="hero-title" className="display flex max-w-[14ch] flex-col text-[clamp(3.4rem,10.5vw,9.5rem)]">
          {['Seven days', 'above', 'everything.'].map((line, i) => (
            <span key={line} className="-my-[0.2em] block overflow-hidden px-[0.06em] py-[0.2em] -mx-[0.06em]">
              <motion.span
                className={i === 1 ? 'inline-block italic text-sun-soft' : 'inline-block'}
                initial={{ y: '110%' }}
                animate={{ y: '0%' }}
                transition={{ duration: 1.4, ease, delay: 0.25 + i * 0.12 }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease, delay: 0.9 }}
          className="mt-8 flex max-w-xl flex-col gap-8 sm:mt-10"
        >
          <p className="text-[17px] leading-relaxed text-mist sm:text-lg">
            A private station, 408 kilometres up. Fourteen guests, one week, and the only view that has ever made
            astronauts go quiet.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => openReserve()}>
              Reserve a seat <Arrow />
            </Button>
            <a
              href="#journey"
              className="group inline-flex h-13 items-center gap-2 rounded-full px-5 text-[15px] text-mist transition-colors hover:text-ivory"
            >
              See the journey <Arrow className="rotate-90 group-hover:translate-x-0 group-hover:translate-y-0.5" />
            </a>
          </div>
        </motion.div>
      </motion.div>

      <motion.dl
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: 1.4 }}
        className="relative mx-auto grid w-full max-w-[1240px] grid-cols-2 gap-x-6 gap-y-4 border-t hairline px-5 py-6 font-mono text-[12px] sm:grid-cols-4 sm:px-8"
      >
        {stats.map((s) => (
          <div key={s.k} className="flex flex-col gap-1">
            <dt className="eyebrow">{s.k}</dt>
            <dd className="text-ivory">{s.v}</dd>
          </div>
        ))}
        <div className="flex flex-col gap-1">
          <dt className="eyebrow">First launch</dt>
          <dd className="text-sun-soft">
            <Countdown />
          </dd>
        </div>
      </motion.dl>
    </section>
  );
}
