import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { Telemetry } from '../three/OrbitScene';
import { cn } from '../lib/cn';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { Reveal, RevealWords } from '../ui/Reveal';

const OrbitScene = lazy(() => import('../three/OrbitScene'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function formatCoord(v: number, pos: string, neg: string) {
  return `${Math.abs(v).toFixed(2)}° ${v >= 0 ? pos : neg}`;
}

const TIMES = [
  // Sun azimuth around the planet; the camera sits on +Z.
  { label: 'Dawn', angle: 0.15 },
  { label: 'Noon', angle: 1.2 },
  { label: 'Dusk', angle: 2.95 },
  { label: 'Night', angle: -1.57 },
];

export function Centrepiece() {
  const host = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [near, setNear] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [sunAngle, setSunAngle] = useState(0.15);
  const [follow, setFollow] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [telemetry, setTelemetry] = useState<Telemetry>({ lat: 0, lon: 0, daylight: true });

  useEffect(() => {
    setWebgl(hasWebGL());
    if (reduce) setPlaying(false);
  }, [reduce]);

  // Only download three.js when the section is about to scroll into view.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="explore" aria-labelledby="explore-title" className="relative overflow-hidden border-t hairline py-28 sm:py-40">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <Reveal>
              <p className="eyebrow">Explore the orbit</p>
            </Reveal>
            <h2 id="explore-title" className="display mt-5 max-w-[16ch] text-[clamp(2.6rem,6.4vw,5.6rem)]">
              <RevealWords text="Ninety-two minutes" /> <RevealWords text="around the world." delay={0.2} className="italic text-sun-soft" />
            </h2>
          </div>
          <Reveal delay={0.15}>
            <p className="max-w-sm text-[15px] leading-relaxed text-mist">
              Drag to turn the planet. Change the time of day, or ride along with the station on its 51.6° orbit.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.1} y={40}>
          <div
            ref={host}
            className="relative mt-14 aspect-[4/5] w-full overflow-hidden rounded-[28px] border hairline bg-[radial-gradient(120%_80%_at_50%_20%,#0d1424_0%,#05060a_70%)] sm:aspect-[16/10] lg:aspect-[16/8.5]"
          >
            {webgl && near ? (
              <ErrorBoundary
                fallback={(retry) => (
                  <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-mist">
                    The 3D orbit view stopped responding.
                    <button type="button" onClick={retry} className="glass rounded-full px-4 py-2 text-[12px] text-ivory">
                      Try again
                    </button>
                  </div>
                )}
              >
                <Suspense fallback={<SceneLoading />}>
                  <OrbitScene sunAngle={sunAngle} follow={follow} playing={playing} onTelemetry={setTelemetry} />
                </Suspense>
              </ErrorBoundary>
            ) : webgl ? (
              <SceneLoading />
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-center text-mist">
                Your browser does not support WebGL, so the 3D orbit view is unavailable.
              </div>
            )}

            {/* HUD */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 font-mono text-[11px] sm:p-6">
              <div className="glass rounded-2xl px-3.5 py-2.5">
                <p className="eyebrow !text-[10px]">Veyra Station · over</p>
                <p className="mt-1 tabular-nums text-ivory" aria-live="off">
                  {formatCoord(telemetry.lat, 'N', 'S')} · {formatCoord(telemetry.lon, 'E', 'W')}
                </p>
              </div>
              <div className="glass flex items-center gap-2 rounded-full px-3 py-2">
                <span
                  className={cn(
                    'size-1.5 rounded-full transition-colors duration-700',
                    telemetry.daylight ? 'bg-sun shadow-[0_0_10px_var(--color-sun)]' : 'bg-atmo shadow-[0_0_10px_var(--color-atmo)]',
                  )}
                />
                <span className="text-ivory">{telemetry.daylight ? 'Day pass' : 'Night pass'}</span>
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
              <fieldset className="glass flex rounded-full p-1">
                <legend className="sr-only">Time of day on the planet</legend>
                {TIMES.map((t) => (
                  <label key={t.label} className="relative flex-1 cursor-pointer sm:flex-none">
                    <input
                      type="radio"
                      name="time"
                      className="peer sr-only"
                      checked={Math.abs(sunAngle - t.angle) < 0.01}
                      onChange={() => setSunAngle(t.angle)}
                    />
                    <span className="block rounded-full px-3.5 py-1.5 text-center text-[12px] text-mist transition-colors duration-300 peer-checked:bg-ivory peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-sun hover:text-ivory peer-checked:hover:text-void">
                      {t.label}
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-pressed={playing}
                  className="glass flex-1 rounded-full px-4 py-2 text-[12px] text-ivory transition-colors hover:bg-ivory/10 sm:flex-none"
                >
                  {playing ? 'Pause orbit' : 'Play orbit'}
                </button>
                <button
                  type="button"
                  onClick={() => setFollow((f) => !f)}
                  aria-pressed={follow}
                  className={cn(
                    'flex-1 rounded-full px-4 py-2 text-[12px] transition-colors sm:flex-none',
                    follow ? 'bg-sun text-void' : 'glass text-ivory hover:bg-ivory/10',
                  )}
                >
                  {follow ? 'Back to Earth view' : 'Ride with the station'}
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function SceneLoading() {
  return (
    <div className="absolute inset-0 flex items-center justify-center" role="status">
      <div className="size-[52%] max-w-[420px] animate-pulse rounded-full bg-[radial-gradient(circle_at_35%_30%,#16294a,#070b14_70%)] shadow-[0_0_80px_10px_rgb(127_178_255/0.12)]" />
      <span className="sr-only">Loading the 3D orbit view</span>
    </div>
  );
}
