import { useReserve } from '../lib/reserve-context';
import { Arrow, Button } from '../ui/Button';
import { Starfield } from '../ui/Starfield';
import { Logo } from './Nav';

const COLUMNS = [
  { title: 'Experience', links: [['Journey', '#journey'], ['Station', '#station'], ['Explore', '#explore']] },
  { title: 'Missions', links: [['Tiers', '#missions'], ['FAQ', '#faq'], ['Reserve', '#reserve']] },
  { title: 'Company', links: [['Press', '#top'], ['Careers', '#top'], ['Contact', 'mailto:guests@veyra.example']] },
] as const;

export function Footer() {
  const { openReserve } = useReserve();
  return (
    <footer className="relative isolate overflow-hidden border-t hairline">
      <div className="absolute inset-0 -z-10 opacity-60">
        <Starfield density={0.5} />
      </div>
      <div className="mx-auto max-w-[1240px] px-5 pt-28 sm:px-8 sm:pt-36">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <h2 className="display max-w-[12ch] text-[clamp(2.8rem,7vw,6.4rem)]">
            The window seat is <span className="italic text-sun-soft">waiting.</span>
          </h2>
          <Button size="lg" onClick={() => openReserve()}>
            Reserve a seat <Arrow />
          </Button>
        </div>

        <div className="mt-24 grid gap-10 border-t hairline py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <Logo className="text-ivory" />
            <p className="max-w-xs text-[13px] leading-relaxed text-dim">
              Veyra Orbital is a fictional company created for a design and engineering exercise. No seats are sold and no
              payments are taken.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="eyebrow">{col.title}</p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      onClick={
                        href === '#reserve'
                          ? (e) => {
                              e.preventDefault();
                              openReserve();
                            }
                          : undefined
                      }
                      className="text-[14px] text-mist transition-colors hover:text-ivory"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t hairline py-6 font-mono text-[11px] text-dim sm:flex-row sm:justify-between">
          <span>© 2026 Veyra Orbital (fictional)</span>
          <span>37.0° N · 25.1° W — Santa Maria, Azores</span>
        </div>
      </div>

      {/* Oversized wordmark, cropped by the viewport */}
      <p
        aria-hidden
        className="pointer-events-none select-none bg-gradient-to-b from-ivory/[0.09] to-transparent bg-clip-text text-center font-mono text-[25vw] font-medium leading-[0.8] tracking-[-0.04em] text-transparent"
      >
        VEYRA
      </p>
    </footer>
  );
}
