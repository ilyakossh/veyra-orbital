import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { useRef, useState } from 'react';
import { cn } from '../lib/cn';

interface Stage {
  n: string;
  name: string;
  title: string;
  body: string;
  facts: [string, string][];
}

const STAGES: Stage[] = [
  {
    n: '01',
    name: 'Launch',
    title: 'Eight minutes to leave the planet.',
    body: 'You lift off from Veyra Spaceport on Santa Maria, Azores, at dawn. The pressure builds, then falls away. By the time the engines cut, the sky outside has turned black.',
    facts: [
      ['Duration', '8 min 32 s'],
      ['Peak load', '3.1 g'],
    ],
  },
  {
    n: '02',
    name: 'Orbit',
    title: 'A slow chase above the clouds.',
    body: 'For five hours your capsule climbs and closes on the station. There is nothing to do but float, look down, and watch whole weather systems turn beneath you.',
    facts: [
      ['Rendezvous', '5 h 10 min'],
      ['Orbit', '92 min'],
    ],
  },
  {
    n: '03',
    name: 'Station',
    title: 'Seven days. A hundred and twelve sunrises.',
    body: 'Veyra Station turns a full lap of the Earth every ninety-two minutes. You sleep facing the planet, eat by the window and lose track of which ocean you are crossing.',
    facts: [
      ['Stay', '7 nights'],
      ['Sunrises', '16 / day'],
    ],
  },
  {
    n: '04',
    name: 'Return',
    title: 'A bright line across the sky, then the sea.',
    body: 'A deorbit burn over the Pacific. Forty minutes of plasma glow at the window, four parachutes, and a gentle splashdown with the recovery ship already in sight.',
    facts: [
      ['Re-entry', '40 min'],
      ['Splashdown', 'Atlantic'],
    ],
  },
];

// Where each stage begins along the scroll (0–1). Launch gets the most room.
const BOUNDS = [0, 0.28, 0.5, 0.76, 1];

// Starts and ends on the limb of the Earth circle (cx 500, cy 1560, r 1000).
const TRAJECTORY = 'M150 623 C175 450 280 300 440 258 C540 232 640 228 740 246 C850 266 905 420 872 632';

function stageAt(p: number) {
  for (let i = BOUNDS.length - 2; i >= 0; i--) if (p >= BOUNDS[i]!) return i;
  return 0;
}

/** Piecewise telemetry so the numbers tell the same story as the path. */
function telemetry(p: number) {
  const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
  const t = (from: number, to: number) => (p - from) / (to - from);
  let alt: number;
  let vel: number;
  if (p < 0.28) {
    alt = lerp(0, 210, Math.pow(t(0, 0.28), 1.4));
    vel = lerp(0, 27_400, Math.pow(t(0, 0.28), 1.8));
  } else if (p < 0.5) {
    alt = lerp(210, 408, t(0.28, 0.5));
    vel = lerp(27_400, 27_580, t(0.28, 0.5));
  } else if (p < 0.76) {
    alt = 408;
    vel = 27_580;
  } else {
    alt = lerp(408, 0, Math.pow(t(0.76, 1), 0.8));
    vel = lerp(27_580, 0, Math.pow(t(0.76, 1), 0.6));
  }
  return { alt, vel };
}

export function Journey() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const [stage, setStage] = useState(0);

  useMotionValueEvent(scrollYProgress, 'change', (p) => setStage(stageAt(p)));

  return (
    <section id="journey" ref={ref} aria-labelledby="journey-title" className="relative h-[420vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        <div className="mx-auto grid h-full w-full max-w-[1240px] grid-rows-[minmax(0,1fr)_auto_auto] gap-4 px-5 pb-8 pt-24 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[1fr] lg:gap-12 lg:pt-28">
          {/* Copy */}
          <div className="order-2 flex flex-col justify-end lg:order-1 lg:justify-center">
            <p className="eyebrow mb-4 hidden lg:block">The journey</p>
            <h2 id="journey-title" className="sr-only">
              The journey: launch, orbit, station, return
            </h2>
            <div className="relative min-h-[15rem] sm:min-h-[16rem] lg:min-h-[22rem]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={stage}
                  initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  aria-live="polite"
                >
                  <p className="font-mono text-[12px] tracking-[0.18em] text-sun">
                    {STAGES[stage]!.n} — {STAGES[stage]!.name.toUpperCase()}
                  </p>
                  <h3 className="display mt-4 text-[clamp(2rem,4.4vw,3.6rem)]">{STAGES[stage]!.title}</h3>
                  <p className="mt-5 max-w-md text-[15px] leading-relaxed text-mist sm:text-base">{STAGES[stage]!.body}</p>
                  <dl className="mt-6 flex gap-8 font-mono text-[12px]">
                    {STAGES[stage]!.facts.map(([k, v]) => (
                      <div key={k}>
                        <dt className="eyebrow">{k}</dt>
                        <dd className="mt-1 text-ivory">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Visual */}
          <div className="relative order-1 min-h-0 lg:order-2">
            <TrajectoryVisual progress={progress} />
          </div>

          {/* Stage rail */}
          <ol className="order-3 grid grid-cols-4 gap-2 lg:col-span-2 lg:mt-auto">
            {STAGES.map((s, i) => (
              <StageTick key={s.n} stage={s} index={i} active={i === stage} progress={progress} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function StageTick({
  stage,
  index,
  active,
  progress,
}: {
  stage: Stage;
  index: number;
  active: boolean;
  progress: MotionValue<number>;
}) {
  const from = BOUNDS[index]!;
  const to = BOUNDS[index + 1]!;
  const fill = useTransform(progress, [from, to], [0, 1], { clamp: true });
  return (
    <li className="flex flex-col gap-2.5" aria-current={active ? 'step' : undefined}>
      <div className="relative h-px overflow-hidden bg-line-strong">
        <motion.div style={{ scaleX: fill }} className="absolute inset-0 origin-left bg-sun" />
      </div>
      <span
        className={cn(
          'font-mono text-[11px] tracking-[0.14em] transition-colors duration-500',
          active ? 'text-ivory' : 'text-dim',
        )}
      >
        {stage.n} <span className="hidden sm:inline">{stage.name}</span>
      </span>
    </li>
  );
}

function TrajectoryVisual({ progress }: { progress: MotionValue<number> }) {
  const pathRef = useRef<SVGPathElement>(null);
  const craftRef = useRef<SVGGElement>(null);
  const altRef = useRef<HTMLSpanElement>(null);
  const velRef = useRef<HTMLSpanElement>(null);

  // Imperative updates: 60 fps without re-rendering React.
  useMotionValueEvent(progress, 'change', (p) => {
    const path = pathRef.current;
    if (path && craftRef.current) {
      const len = path.getTotalLength();
      const pt = path.getPointAtLength(len * Math.min(1, Math.max(0, p)));
      craftRef.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
    }
    const { alt, vel } = telemetry(p);
    if (altRef.current) altRef.current.textContent = Math.round(alt).toString().padStart(3, '0');
    if (velRef.current) velRef.current.textContent = Math.round(vel).toLocaleString('en-US');
  });

  const glow = useTransform(progress, [0.82, 0.9, 0.98], [0, 0.7, 0]);
  const stationOpacity = useTransform(progress, [0.4, 0.5, 0.76, 0.84], [0.35, 1, 1, 0.35]);

  return (
    <div className="relative h-full w-full">
      <svg
        viewBox="0 0 1000 640"
        className="absolute inset-0 size-full overflow-visible [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent),linear-gradient(to_bottom,black_70%,transparent)] [mask-composite:intersect]"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      >
        <defs>
          <radialGradient id="j-earth" cx="50%" cy="0%" r="100%">
            <stop offset="0%" stopColor="#0f1f3a" />
            <stop offset="12%" stopColor="#08101e" />
            <stop offset="40%" stopColor="#05060a" />
          </radialGradient>
          <linearGradient id="j-path" x1="0" x2="1">
            <stop offset="0%" stopColor="#f3d7ac" />
            <stop offset="55%" stopColor="#ece6da" />
            <stop offset="100%" stopColor="#ff9f6b" />
          </linearGradient>
          <filter id="j-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        {/* Orbit altitude guide */}
        <ellipse cx="500" cy="1540" rx="1120" ry="1310" fill="none" stroke="rgb(236 230 218 / 0.12)" strokeDasharray="2 7" />
        <text x="60" y="246" className="fill-[rgb(236_230_218/0.35)] font-mono text-[13px] tracking-[0.2em]">
          408 KM
        </text>
        <line x1="130" x2="210" y1="242" y2="242" stroke="rgb(236 230 218 / 0.18)" />

        {/* Earth */}
        <circle cx="500" cy="1560" r="1000" fill="url(#j-earth)" />
        <circle cx="500" cy="1560" r="1000" fill="none" stroke="#7fb2ff" strokeOpacity="0.55" strokeWidth="1.5" />
        <circle cx="500" cy="1560" r="1010" fill="none" stroke="#7fb2ff" strokeOpacity="0.18" strokeWidth="14" filter="url(#j-blur)" />

        {/* Ground track: full path, faint */}
        <path d={TRAJECTORY} fill="none" stroke="rgb(236 230 218 / 0.12)" strokeWidth="1.25" strokeDasharray="3 6" />
        {/* Flown path, drawn by scroll */}
        <motion.path
          ref={pathRef}
          d={TRAJECTORY}
          fill="none"
          stroke="url(#j-path)"
          strokeWidth="1.75"
          strokeLinecap="round"
          style={{ pathLength: progress }}
        />

        {/* Station */}
        <motion.g style={{ opacity: stationOpacity }} transform="translate(612 226)">
          <circle r="22" fill="none" stroke="rgb(236 230 218 / 0.5)" />
          <rect x="-34" y="-3" width="20" height="6" fill="rgb(228 185 127 / 0.65)" />
          <rect x="14" y="-3" width="20" height="6" fill="rgb(228 185 127 / 0.65)" />
          <circle r="4" fill="#ece6da" />
          <text y="-34" textAnchor="middle" className="fill-[rgb(236_230_218/0.6)] font-mono text-[12px] tracking-[0.2em]">
            VEYRA
          </text>
        </motion.g>

        {/* Re-entry plasma */}
        <motion.ellipse style={{ opacity: glow }} cx="897" cy="470" rx="7" ry="34" fill="#ff9f6b" filter="url(#j-blur)" opacity="0" />

        {/* Craft */}
        <g ref={craftRef} transform="translate(150 623)">
          <circle r="14" fill="rgb(243 215 172 / 0.18)" />
          <circle r="4.5" fill="#fff" />
        </g>
      </svg>

      {/* Telemetry */}
      <div className="pointer-events-none absolute right-0 top-0 flex gap-6 font-mono text-[11px] sm:gap-10 lg:top-4">
        <div>
          <p className="eyebrow">Altitude</p>
          <p className="mt-1 text-lg tabular-nums text-ivory sm:text-2xl">
            <span ref={altRef}>000</span>
            <span className="ml-1 text-[11px] text-dim">km</span>
          </p>
        </div>
        <div>
          <p className="eyebrow">Velocity</p>
          <p className="mt-1 text-lg tabular-nums text-ivory sm:text-2xl">
            <span ref={velRef}>0</span>
            <span className="ml-1 text-[11px] text-dim">km/h</span>
          </p>
        </div>
      </div>
    </div>
  );
}
