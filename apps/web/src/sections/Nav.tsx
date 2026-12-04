import { EASE } from '../design/motion';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { useReserve } from '../lib/reserve-context';
import { Button } from '../ui/Button';

const links = [
  { href: '#journey', label: 'Journey' },
  { href: '#station', label: 'Station' },
  { href: '#explore', label: 'Explore' },
  { href: '#missions', label: 'Missions' },
  { href: '#faq', label: 'FAQ' },
];

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden fill="none">
        <circle cx="12" cy="12" r="5.25" stroke="currentColor" strokeWidth="1.25" />
        <ellipse cx="12" cy="12" rx="10.5" ry="3.4" stroke="var(--color-sun)" strokeWidth="1" transform="rotate(-22 12 12)" />
      </svg>
      <span className="font-mono text-[12px] font-medium tracking-[0.32em]">VEYRA</span>
    </span>
  );
}

export function Nav() {
  const { openReserve } = useReserve();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Distance travelled in the current direction. Inertial scrolling (Lenis) eases
  // per-frame deltas towards zero, so a per-frame check would flicker the bar.
  const travel = useRef(0);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const delta = y - (scrollY.getPrevious() ?? y);
    setScrolled(y > 24);
    if (delta === 0) return;
    if (Math.sign(delta) !== Math.sign(travel.current)) travel.current = 0;
    travel.current += delta;
    if (y < 640 || travel.current < -48) setHidden(false);
    else if (travel.current > 96) setHidden(true);
  });

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: hidden ? -88 : 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: EASE }}
      className="fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6"
    >
      <nav
        aria-label="Primary"
        className={cn(
          'mx-auto flex h-14 max-w-[1240px] items-center justify-between rounded-full pl-5 pr-2 transition-[background-color,border-color,backdrop-filter] duration-500',
          scrolled ? 'glass' : 'border border-transparent',
        )}
      >
        <a href="#top" aria-label="Veyra Orbital, back to top" className="text-ivory">
          <Logo />
        </a>
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="rounded-full px-3.5 py-2 text-[13px] text-mist transition-colors duration-300 hover:text-ivory"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <Button size="sm" onClick={() => openReserve()}>
          Reserve a seat
        </Button>
      </nav>
    </motion.header>
  );
}
