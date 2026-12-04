import { useEffect, useState } from 'react';

const FIRST_LAUNCH = Date.UTC(2031, 2, 14, 6, 42, 0); // VO-31A, 14 Mar 2031 06:42 UTC

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function Countdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const { d, h, m, s } = parts(FIRST_LAUNCH - now);
  return (
    <span className="tabular-nums" aria-label={`${d} days, ${h} hours and ${m} minutes until the first launch`}>
      T−{d}<span className="text-dim">d</span> {pad(h)}
      <span className="text-dim">:</span>
      {pad(m)}
      <span className="text-dim">:</span>
      <span aria-hidden>{pad(s)}</span>
    </span>
  );
}
