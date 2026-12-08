import { formatEur, getCabin, getTier, type ReservationDTO } from '@veyra/shared';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { EASE } from '../design/motion';
import { Button } from '../ui/Button';
import { formatDate } from './form';

/** Confirmation screen shown once the API has held the seat. */
export function Success({
  reservation,
  headingRef,
  onDone,
}: {
  reservation: ReservationDTO;
  headingRef: React.RefObject<HTMLHeadingElement>;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const cabin = getCabin(reservation.cabin);
  const tier = getTier(reservation.tier);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reservation.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the reference is still selectable */
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="flex flex-1 flex-col overflow-y-auto px-5 py-10 sm:px-8"
    >
      <div className="relative mx-auto mb-10 size-40">
        <svg viewBox="0 0 160 160" className="absolute inset-0" aria-hidden>
          <motion.circle
            cx="80"
            cy="80"
            r="44"
            fill="none"
            className="stroke-ivory"
            strokeWidth="1.25"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: EASE }}
          />
          <motion.ellipse
            cx="80"
            cy="80"
            rx="74"
            ry="24"
            fill="none"
            className="stroke-sun"
            strokeWidth="1"
            transform="rotate(-22 80 80)"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.6, ease: EASE, delay: 0.3 }}
          />
          <motion.path
            d="M64 81l11 11 22-24"
            fill="none"
            className="stroke-sun"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: EASE, delay: 0.9 }}
          />
        </svg>
      </div>

      <p className="eyebrow text-center !text-sun">Seat held</p>
      <h2 ref={headingRef} tabIndex={-1} className="display mt-3 text-center text-[2.6rem] outline-none sm:text-[3.2rem]">
        See you in orbit, {reservation.firstName}.
      </h2>
      <p className="mx-auto mt-4 max-w-sm text-center text-[15px] leading-relaxed text-mist">
        Your {cabin.name} cabin on {reservation.missionCode} is held for 14 days. Our guest team will contact you at{' '}
        <span className="text-ivory">{reservation.email}</span> to arrange your medical.
      </p>

      <button
        type="button"
        onClick={copy}
        className="group mx-auto mt-8 flex items-center gap-3 rounded-2xl border border-line-strong px-5 py-3 transition-colors hover:border-sun/60"
        aria-label={`Reservation reference ${reservation.reference}. Copy to clipboard`}
      >
        <span className="font-mono text-xl tracking-[0.12em] text-ivory">{reservation.reference}</span>
        <span className="font-mono text-[11px] text-dim group-hover:text-sun">{copied ? 'Copied' : 'Copy'}</span>
      </button>

      <dl className="mx-auto mt-10 grid w-full max-w-sm grid-cols-2 gap-x-6 gap-y-4 font-mono text-[12px]">
        <div>
          <dt className="eyebrow">Launch</dt>
          <dd className="mt-1 text-ivory">{formatDate(reservation.launchDate)}</dd>
        </div>
        <div>
          <dt className="eyebrow">Tier</dt>
          <dd className="mt-1 text-ivory">
            {tier.name} × {reservation.guests}
          </dd>
        </div>
        <div>
          <dt className="eyebrow">Total</dt>
          <dd className="mt-1 text-ivory">{formatEur(reservation.totalEur)}</dd>
        </div>
        <div>
          <dt className="eyebrow">Deposit</dt>
          <dd className="mt-1 text-sun">{formatEur(reservation.depositEur)}</dd>
        </div>
      </dl>

      <div className="mt-auto flex justify-center pt-12">
        <Button onClick={onDone} variant="ghost">
          Back to the site
        </Button>
      </div>
    </motion.div>
  );
}
