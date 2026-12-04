import { EASE } from '../design/motion';
import * as Dialog from '@radix-ui/react-dialog';
import {
  depositFor,
  formatEur,
  getCabin,
  getTier,
  quoteTotalEur,
  reservationRequestSchema,
  type ReservationDTO,
} from '@veyra/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { ApiError, api } from '../lib/api';
import { cn } from '../lib/cn';
import { useReserve } from '../lib/reserve-context';
import { setScrollLocked } from '../lib/useLenis';
import { Arrow, Button } from '../ui/Button';
import {
  FIELD_STEP,
  STEPS,
  defaultValues,
  formatDate,
  newIdempotencyKey,
  stepResolver,
  type FormValues,
  type StepContext,
  type StepIndex,
} from './form';
import { CabinStep, ConfirmStep, GuestStep, MissionStep } from './steps';

const ease = EASE;

export default function ReserveDialog() {
  const { open, setOpen, initialTier } = useReserve();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<StepIndex>(0);
  const [direction, setDirection] = useState(1);
  const [result, setResult] = useState<ReservationDTO | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  const missions = useQuery({ queryKey: ['missions'], queryFn: api.missions, enabled: open });

  // The resolver reads the live step + mission through a ref, so it never goes stale.
  const ctxRef = useRef<StepContext>({ step: 0 });
  const form = useForm<FormValues>({
    defaultValues,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    resolver: stepResolver(() => ctxRef.current),
  });
  const missionId = useWatch({ control: form.control, name: 'missionId' });
  const mission = useMemo(() => missions.data?.find((m) => m.id === missionId), [missions.data, missionId]);
  ctxRef.current = { step, launchDate: mission?.launchDate, availability: mission?.availability };

  // Pre-select the tier the visitor clicked on, but only before they have started.
  useEffect(() => {
    if (open && step === 0 && !form.formState.isDirty) form.setValue('tier', initialTier);
  }, [open, initialTier, step, form]);

  useEffect(() => {
    setScrollLocked(open);
  }, [open]);

  // Each step starts at the top, and focus moves to its heading so screen readers announce it.
  useEffect(() => {
    if (!open) return;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    headingRef.current?.focus({ preventScroll: true });
  }, [step, result, open]);

  const goTo = (next: StepIndex) => {
    setDirection(next > step ? 1 : -1);
    setBanner(null);
    setStep(next);
  };

  const reserve = useMutation({
    mutationFn: ({ body, key }: { body: ReturnType<typeof reservationRequestSchema.parse>; key: string }) => api.reserve(body, key),
    onSuccess: (reservation) => {
      setResult(reservation);
      attempt.current = null;
      void queryClient.invalidateQueries({ queryKey: ['missions'] });
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) return setBanner('Something unexpected happened. Please try again.');
      if (err.code === 'SOLD_OUT') {
        void queryClient.invalidateQueries({ queryKey: ['missions'] });
        form.setValue('cabin', '');
        goTo(1);
        form.setError('cabin', { message: err.message });
        return;
      }
      if (err.fields && Object.keys(err.fields).length) {
        let first: StepIndex = 3;
        for (const [field, message] of Object.entries(err.fields)) {
          const key = field as keyof FormValues;
          if (key in FIELD_STEP) {
            first = Math.min(first, FIELD_STEP[key]) as StepIndex;
            form.setError(key, { message });
          }
        }
        if (first !== step) goTo(first);
        setBanner(err.message);
        return;
      }
      setBanner(err.message);
    },
  });

  const onContinue = form.handleSubmit(() => {
    if (step < 3) return goTo((step + 1) as StepIndex);

    const parsed = reservationRequestSchema.safeParse(form.getValues());
    if (!parsed.success) {
      // Should not happen — each step was validated — but never send a bad payload.
      setBanner('Some details need attention.');
      return;
    }
    // Same body → same key, so a retry after a timeout can never create a second booking.
    const body = JSON.stringify(parsed.data);
    if (attempt.current?.body !== body) attempt.current = { body, key: newIdempotencyKey() };
    reserve.mutate({ body: parsed.data, key: attempt.current.key });
  });

  const close = (next: boolean) => {
    setOpen(next);
    if (!next && result) {
      // Start fresh next time once a booking is done.
      setTimeout(() => {
        form.reset(defaultValues);
        setResult(null);
        setStep(0);
        reserve.reset();
      }, 400);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={close}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[60] bg-void/70 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-y-0 right-0 z-[70] flex w-full flex-col border-l hairline bg-night shadow-2xl outline-none sm:max-w-[600px]"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ duration: 0.7, ease }}
                data-lenis-prevent
              >
                <header className="flex items-center justify-between border-b hairline px-5 py-4 sm:px-8">
                  <Dialog.Title className="eyebrow !text-ivory">Reserve a seat</Dialog.Title>
                  <Dialog.Close
                    className="flex size-9 items-center justify-center rounded-full text-mist transition-colors hover:bg-ivory/[0.06] hover:text-ivory"
                    aria-label="Close reservation"
                  >
                    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </Dialog.Close>
                </header>

                {result ? (
                  <Success reservation={result} headingRef={headingRef} onDone={() => close(false)} />
                ) : (
                  <FormProvider {...form}>
                    <form noValidate onSubmit={onContinue} className="flex min-h-0 flex-1 flex-col">
                      <Progress step={step} onJump={(i) => i < step && goTo(i)} />

                      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-10 sm:px-8">
                        <AnimatePresence mode="wait" initial={false} custom={direction}>
                          <motion.div
                            key={step}
                            custom={direction}
                            initial={{ opacity: 0, x: direction * 32 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: direction * -32 }}
                            transition={{ duration: 0.45, ease }}
                          >
                            <h2 ref={headingRef} tabIndex={-1} className="display pt-2 text-[2.4rem] outline-none sm:text-[2.8rem]">
                              {STEPS[step].title}
                            </h2>
                            <p className="max-w-md pb-7 pt-3 text-[14px] leading-relaxed text-mist">{STEPS[step].intro}</p>
                            {step === 0 &&
                              (missions.isPending ? (
                                <MissionsSkeleton />
                              ) : missions.isError ? (
                                <LoadError onRetry={() => missions.refetch()} />
                              ) : (
                                <MissionStep missions={missions.data} />
                              ))}
                            {step === 1 && <CabinStep mission={mission} />}
                            {step === 2 && <GuestStep launchDate={mission?.launchDate} />}
                            {step === 3 && <ConfirmStep mission={mission} />}
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      <Footer
                        step={step}
                        submitting={reserve.isPending}
                        banner={banner}
                        onBack={() => goTo((step - 1) as StepIndex)}
                        disabled={step === 0 && !missions.data}
                      />
                    </form>
                  </FormProvider>
                )}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function Progress({ step, onJump }: { step: StepIndex; onJump: (i: StepIndex) => void }) {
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
                    transition={{ duration: 0.6, ease }}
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

function Footer({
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

function MissionsSkeleton() {
  return (
    <div className="grid gap-2.5" role="status" aria-label="Loading mission dates">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-[74px] animate-pulse rounded-2xl border hairline bg-ivory/[0.03]" style={{ animationDelay: `${i * 80}ms` }} />
      ))}
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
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

function Success({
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
            stroke="#ece6da"
            strokeWidth="1.25"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease }}
          />
          <motion.ellipse
            cx="80"
            cy="80"
            rx="74"
            ry="24"
            fill="none"
            stroke="#e4b97f"
            strokeWidth="1"
            transform="rotate(-22 80 80)"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.6, ease, delay: 0.3 }}
          />
          <motion.path
            d="M64 81l11 11 22-24"
            fill="none"
            stroke="#e4b97f"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease, delay: 0.9 }}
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
