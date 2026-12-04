import { motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { CountrySelect, PhoneField } from '../reserve/country-fields';
import { TextField } from '../reserve/fields';
import { Logo } from '../sections/Nav';
import { Arrow, Button } from '../ui/Button';
import { DURATION, EASE, STAGGER } from './motion';

/**
 * Living styleguide at /styleguide. Everything here is the production component or token,
 * rendered in isolation, so the page cannot drift from the site.
 */

const COLORS: { token: string; role: string }[] = [
  { token: 'void', role: 'Page background' },
  { token: 'night', role: 'Raised surface: cards, sheet' },
  { token: 'deep', role: 'Highest surface' },
  { token: 'ivory', role: 'Primary text, primary button' },
  { token: 'mist', role: 'Body text' },
  { token: 'dim', role: 'Labels, metadata' },
  { token: 'line', role: 'Hairlines' },
  { token: 'line-strong', role: 'Inputs, active borders' },
  { token: 'sun', role: 'Accent: sunrise, focus, selection' },
  { token: 'sun-soft', role: 'Accent text on dark' },
  { token: 'atmo', role: 'Atmosphere, windows, night pass' },
  { token: 'danger', role: 'Errors' },
  { token: 'ok', role: 'Success' },
];

const TYPE: { name: string; className: string; spec: string; sample: string }[] = [
  { name: 'Display XL', className: 'display text-[clamp(3.4rem,10.5vw,9.5rem)]', spec: 'Instrument Serif · clamp(54–152px) · 0.95', sample: 'Seven days' },
  { name: 'Display L', className: 'display text-[clamp(2.6rem,6.4vw,5.6rem)]', spec: 'Instrument Serif · clamp(42–90px) · 0.95', sample: 'Eight cabins.' },
  { name: 'Display italic', className: 'display italic text-sun-soft text-[clamp(2.6rem,6.4vw,5.6rem)]', spec: 'Instrument Serif Italic · accent', sample: 'on the world.' },
  { name: 'Display S', className: 'display text-4xl', spec: 'Instrument Serif · 36px', sample: 'Solstice' },
  { name: 'Body L', className: 'text-lg text-mist', spec: 'Geist · 18px · 1.6 · mist', sample: 'A private station, 408 kilometres up.' },
  { name: 'Body', className: 'text-[15px] leading-relaxed text-mist', spec: 'Geist · 15px · 1.65 · mist', sample: 'Every tier includes launch, seven nights aboard and return.' },
  { name: 'Eyebrow', className: 'eyebrow', spec: 'Geist Mono · 11px · 0.18em · uppercase', sample: 'Mission tiers' },
  { name: 'Telemetry', className: 'font-mono text-2xl tabular-nums text-ivory', spec: 'Geist Mono · tabular figures', sample: '27,580 km/h' },
];

const RADII = [
  { name: 'Field', className: 'rounded-xl', px: '12px' },
  { name: 'Option card', className: 'rounded-2xl', px: '16px' },
  { name: 'Card', className: 'rounded-3xl', px: '24px' },
  { name: 'Feature', className: 'rounded-[28px]', px: '28px' },
  { name: 'Pill', className: 'rounded-full', px: '9999px' },
];

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t hairline py-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
        <div>
          <h2 id={`${id}-title`} className="display text-4xl">
            {title}
          </h2>
          <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-mist">{lead}</p>
        </div>
        <div>{children}</div>
      </div>
    </section>
  );
}

function Swatch({ token, role }: { token: string; role: string }) {
  const [value, setValue] = useState('');
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim());
  }, [token]);
  return (
    <li className="overflow-hidden rounded-2xl border hairline bg-night">
      <div className="h-20 border-b hairline" style={{ background: `var(--color-${token})` }} />
      <div className="p-4">
        <p className="font-mono text-[12px] text-ivory">--color-{token}</p>
        <p className="mt-1 font-mono text-[11px] text-dim">{value}</p>
        <p className="mt-2 text-[13px] text-mist">{role}</p>
      </div>
    </li>
  );
}

function MotionDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className="rounded-3xl border hairline bg-night p-8">
      <div className="flex flex-wrap items-end gap-x-3 overflow-hidden" key={run}>
        {['Fast', 'to', 'respond,', 'slow', 'to', 'settle.'].map((w, i) => (
          <span key={i} className="-mb-[0.22em] inline-block overflow-hidden pb-[0.22em]">
            <motion.span
              className="display inline-block text-5xl"
              initial={{ y: '105%' }}
              animate={{ y: '0%' }}
              transition={{ duration: DURATION.slow, ease: EASE, delay: i * STAGGER }}
            >
              {w}
            </motion.span>
          </span>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-6 font-mono text-[12px] text-mist">
        <span>ease-out-expo · cubic-bezier({EASE.join(', ')})</span>
        <span>
          fast {DURATION.fast}s · base {DURATION.base}s · slow {DURATION.slow}s · cinematic {DURATION.cinematic}s
        </span>
        <Button size="sm" variant="ghost" onClick={() => setRun((r) => r + 1)}>
          Replay
        </Button>
      </div>
    </div>
  );
}

function FieldsDemo() {
  const [phone, setPhone] = useState<{ country: 'EE' | ''; national: string }>({ country: 'EE', national: '5555 0100' });
  const [nat, setNat] = useState('');
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="First name" defaultValue="Ada" />
      <TextField label="Last name" placeholder="Last name" />
      <TextField label="Email" defaultValue="ada@" error="Enter a valid email address" />
      <TextField label="Date of birth" type="date" hint="18 or older on launch day" />
      <PhoneField country={phone.country} national={phone.national} onChange={(v) => setPhone(v as typeof phone)} />
      <CountrySelect label="Nationality" value={nat} onChange={setNat} />
    </div>
  );
}

const NAV = [
  ['colour', 'Colour'],
  ['type', 'Type'],
  ['motion', 'Motion'],
  ['components', 'Components'],
  ['surfaces', 'Surfaces'],
  ['principles', 'Principles'],
] as const;

export default function Styleguide() {
  useEffect(() => {
    document.title = 'Veyra Orbital — Design system';
  }, []);
  return (
    <div className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8">
      <header className="flex items-center justify-between py-8">
        <a href="/" className="text-ivory" aria-label="Back to the site">
          <Logo />
        </a>
        <nav aria-label="Styleguide" className="hidden gap-1 md:flex">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-full px-3 py-1.5 text-[13px] text-mist hover:text-ivory">
              {label}
            </a>
          ))}
        </nav>
      </header>

      <div className="py-16">
        <p className="eyebrow">Design system · v1</p>
        <h1 className="display mt-5 max-w-[14ch] text-[clamp(3rem,8vw,7rem)]">
          Calm, <span className="italic text-sun-soft">cinematic,</span> exact.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist">
          The tokens and components behind Veyra Orbital. Tokens live in <code className="font-mono text-ivory">styles.css</code>{' '}
          (Tailwind v4 <code className="font-mono text-ivory">@theme</code>) and{' '}
          <code className="font-mono text-ivory">design/motion.ts</code>. Every component below is the production one.
        </p>
      </div>

      <Section id="colour" title="Colour" lead="Near-black space, warm ivory type, one sunrise accent and one atmosphere blue. Nothing else.">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {COLORS.map((c) => (
            <Swatch key={c.token} {...c} />
          ))}
        </ul>
      </Section>

      <Section id="type" title="Type" lead="An editorial serif for emotion, a neutral grotesk for reading, a mono for anything measured.">
        <ul className="flex flex-col divide-y divide-line">
          {TYPE.map((t) => (
            <li key={t.name} className="grid gap-3 py-6 md:grid-cols-[200px_1fr] md:items-baseline">
              <div>
                <p className="text-[13px] text-ivory">{t.name}</p>
                <p className="mt-1 font-mono text-[11px] text-dim">{t.spec}</p>
              </div>
              <p className={t.className}>{t.sample}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="motion" title="Motion" lead="One curve, four durations. Every animation honours prefers-reduced-motion.">
        <MotionDemo />
      </Section>

      <Section id="components" title="Components" lead="Buttons and fields as used in the reservation flow, including error and hint states.">
        <div className="flex flex-col gap-10">
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg">
              Reserve a seat <Arrow />
            </Button>
            <Button>Continue</Button>
            <Button variant="ghost">Back</Button>
            <Button variant="quiet">Quiet</Button>
            <Button loading>Holding</Button>
            <Button disabled>Disabled</Button>
            <Button size="sm">Small</Button>
          </div>
          <FieldsDemo />
        </div>
      </Section>

      <Section id="surfaces" title="Surfaces" lead="Hairline borders instead of shadows; glass only over imagery.">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-3xl border hairline bg-night p-6">
            <p className="eyebrow">Card</p>
            <p className="mt-3 text-[14px] text-mist">bg-night · hairline · rounded-3xl</p>
          </div>
          <div className="rounded-3xl border border-sun/40 bg-[linear-gradient(180deg,rgb(228_185_127/0.09),rgb(228_185_127/0.01)_60%)] p-6 shadow-[0_30px_80px_-40px_rgb(228_185_127/0.45)]">
            <p className="eyebrow !text-sun">Featured</p>
            <p className="mt-3 text-[14px] text-mist">Sun border and glow, used once per view</p>
          </div>
          <div className="relative overflow-hidden rounded-3xl border hairline p-6">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#16294a,#05060a_70%)]" />
            <div className="glass relative rounded-2xl p-4">
              <p className="eyebrow">Glass</p>
              <p className="mt-2 text-[14px] text-mist">HUD over the 3D scene</p>
            </div>
          </div>
        </div>
        <ul className="mt-6 flex flex-wrap gap-4">
          {RADII.map((r) => (
            <li key={r.name} className="flex flex-col items-center gap-2">
              <div className={`size-16 border border-line-strong bg-ivory/[0.03] ${r.className}`} />
              <span className="text-[12px] text-mist">{r.name}</span>
              <span className="font-mono text-[11px] text-dim">{r.px}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="principles" title="Principles" lead="The rules the code enforces, also written down in CLAUDE.md.">
        <ol className="grid gap-4 md:grid-cols-2">
          {[
            ['No images on the critical path', 'Hero, journey and Earth are CSS, SVG and shaders. First paint needs no download.'],
            ['Heavy things load late', 'three.js loads when the 3D section approaches; the reservation flow loads on first open.'],
            ['Motion is optional', 'Framer via MotionConfig, canvas and WebGL loops check prefers-reduced-motion themselves.'],
            ['Tokens, never raw hex', 'Components use theme tokens, so a palette change is one file.'],
            ['One schema, two runtimes', 'Validation lives in packages/shared and runs in the form and in the API.'],
            ['375 to 1920', 'Every layout change is checked at both ends.'],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-3xl border hairline bg-night p-6">
              <p className="font-mono text-[11px] text-sun">{String(i + 1).padStart(2, '0')}</p>
              <p className="display mt-4 text-2xl">{t}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-mist">{d}</p>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
