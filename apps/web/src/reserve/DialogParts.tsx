import { depositFor, formatEur, getTier, quoteTotalEur } from '@veyra/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { useWatch } from 'react-hook-form';
import { EASE } from '../design/motion';
import { cn } from '../lib/cn';
import { Arrow, Button } from '../ui/Button';
import { STEPS, type FormValues, type StepIndex } from './form';

/** Presentational pieces of the reservation sheet. State lives in ReserveDialog. */

export function Progress({ step, onJump }: { step: StepIndex; onJump: (i: StepIndex) => void }) {
  return (
    <nav aria-label="Reservation progress" className="px-5 pb-2 pt-5 sm:px-8">
      <ol className="grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onJump(i as StepIndex)}
                disabled={!done}
                aria-current={current ? 'step' : undefined}
                aria-label={`Step ${i + 1}: ${s.label}${done ? ' (completed, go back)' : ''}`}
                className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
              >
                <span className="relative h-0.5 overflow-hidden rounded-full bg-line-strong">
                  <motion.span
                    className="absolute inset-0 origin-left bg-sun"
                    initial={false}
                    animate={{ scaleX: done || current ? 1 : 0, opacity: current ? 1 : done ? 0.55 : 0 }}
                    transition={{ duration: 0.6, ease: EASE }}
                  />
                </span>
                <span
                  className={cn(
                    'font-mono text-[10.5px] tracking-[0.14em] transition-colors',
                    current ? 'text-ivory' : done ? 'text-mist group-hover:text-ivory' : 'text-dim',
                  )}
                >
                  {String(i + 1).padStart(2, '0')} <span className="hidden sm:inline">{s.label.toUpperCase()}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">
        Step {step + 1} of 4: {STEPS[step].label}
      </p>
    </nav>
  );
}

/** Sticky footer: live price, error banner and the Back / Continue buttons. */
export function Footer({
  step,
  submitting,
  banner,
  onBack,
  disabled,
}: {
  step: StepIndex;
  submitting: boolean;
  banner: string | null;
  onBack: () => void;
  disabled: boolean;
}) {
  const v = useWatch<FormValues>() as FormValues;
  const total = v.cabin ? quoteTotalEur(v.tier, v.cabin, v.guests) : null;
  const fromPrice = getTier(v.tier).pricePerGuestEur * (v.guests || 1);

  return (
    <div className="border-t hairline bg-night/90 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur sm:px-8">
      <AnimatePresence>
        {banner && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <p className="mb-3 rounded-xl border border-danger/30 bg-danger/[0.07] px-4 py-3 text-[13px] text-danger">{banner}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow !text-[10px]">{total ? 'Total' : 'From'}</p>
          <p className="truncate text-[15px] tabular-nums text-ivory">
            {formatEur(total ?? fromPrice)}
            {total && <span className="ml-2 hidden text-[12px] text-sun min-[420px]:inline">deposit {formatEur(depositFor(total))}</span>}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {step > 0 && (
            <Button type="button" variant="ghost" onClick={onBack} disabled={submitting}>
              Back
            </Button>
          )}
          <Button type="submit" loading={submitting} disabled={disabled}>
            {step < 3 ? (
              <>
                Continue <Arrow />
              </>
            ) : submitting ? (
              'Securing your seat…'
            ) : (
              'Hold my seat'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function MissionsSkeleton() {
  return (
    <div className="grid gap-2.5" role="status" aria-label="Loading mission dates">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-[74px] animate-pulse rounded-2xl border hairline bg-ivory/[0.03]" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4 rounded-2xl border border-danger/30 bg-danger/[0.05] p-6">
      <p className="text-[15px] text-ivory">We couldn’t load the launch manifest.</p>
      <p className="text-[13px] text-mist">Mission control may be unreachable. Your details are safe — nothing has been submitted.</p>
      <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
