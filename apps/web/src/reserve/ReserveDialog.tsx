import * as Dialog from '@radix-ui/react-dialog';
import { reservationRequestSchema, type ReservationDTO } from '@veyra/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { EASE } from '../design/motion';
import { ApiError, api } from '../lib/api';
import { useReserve } from '../lib/reserve-context';
import { setScrollLocked } from '../lib/useLenis';
import { Footer, LoadError, MissionsSkeleton, Progress } from './DialogParts';
import {
  FIELD_STEP,
  STEPS,
  defaultValues,
  newIdempotencyKey,
  stepResolver,
  type FormValues,
  type StepContext,
  type StepIndex,
} from './form';
import { CabinStep, ConfirmStep, GuestStep, MissionStep } from './steps';
import { Success } from './Success';

/**
 * The reservation sheet: owns the form, the current step and the booking request.
 * Steps live in ./steps, presentational chrome in ./DialogParts, the confirmation in ./Success.
 */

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
                transition={{ duration: 0.7, ease: EASE }}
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
                            transition={{ duration: 0.45, ease: EASE }}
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
