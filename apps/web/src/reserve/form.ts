import {
  MIN_AGE_YEARS,
  ageOn,
  cabinStepSchema,
  confirmStepSchema,
  getCabin,
  guestStepSchema,
  missionStepSchema,
  type CabinId,
  type CountryCode,
  type TierId,
} from '@veyra/shared';
import type { FieldErrors, Resolver } from 'react-hook-form';
import { z, type ZodTypeAny } from 'zod';

export const STEPS = [
  {
    id: 'mission',
    label: 'Mission',
    title: 'Choose your mission',
    intro: 'Pick a launch date and a tier. The tier sets what your week includes; every tier is seven nights aboard.',
  },
  {
    id: 'cabin',
    label: 'Cabin',
    title: 'Choose your cabin',
    intro: 'Your cabin is your private room on the station: where you sleep, and your own window on Earth. Larger cabins add a one-off supplement.',
  },
  {
    id: 'guest',
    label: 'Guest',
    title: 'Who is flying?',
    intro: 'Lead guest details, written as in the passport. We collect details for your companions during the pre-flight programme.',
  },
  {
    id: 'confirm',
    label: 'Confirm',
    title: 'Review and hold your seat',
    intro: 'Nothing is charged today. Holding a seat reserves your cabin for 14 days while our medical team reviews your clearance.',
  },
] as const;

export type StepIndex = 0 | 1 | 2 | 3;

/** Form state. Looser than the API schema while the guest is still filling it in. */
export interface FormValues {
  missionId: string;
  tier: TierId;
  cabin: CabinId | '';
  guests: number;
  firstName: string;
  lastName: string;
  email: string;
  /** International number, derived from phoneCountry + phoneNational. */
  phone: string;
  phoneCountry: CountryCode | '';
  phoneNational: string;
  dateOfBirth: string;
  nationality: string;
  notes: string;
  acceptTerms: boolean;
}

export const defaultValues: FormValues = {
  missionId: '',
  tier: 'zenith',
  cabin: '',
  guests: 1,
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  phoneCountry: '',
  phoneNational: '',
  dateOfBirth: '',
  nationality: '',
  notes: '',
  acceptTerms: false,
};

/** Which step owns which field — used to route server-side errors back to the right step. */
export const FIELD_STEP: Record<keyof FormValues, StepIndex> = {
  missionId: 0,
  tier: 0,
  cabin: 1,
  guests: 1,
  firstName: 2,
  lastName: 2,
  email: 2,
  phone: 2,
  phoneCountry: 2,
  phoneNational: 2,
  dateOfBirth: 2,
  nationality: 2,
  notes: 2,
  acceptTerms: 3,
};

export interface StepContext {
  step: StepIndex;
  launchDate?: string;
  /** Remaining cabins of each type on the chosen mission. */
  availability?: Record<CabinId, number>;
}

function schemaFor(ctx: StepContext): ZodTypeAny {
  switch (ctx.step) {
    case 0:
      return missionStepSchema;
    case 1:
      return cabinStepSchema.superRefine((v, issue) => {
        const cabin = getCabin(v.cabin);
        if (v.guests > cabin.maxGuests) {
          issue.addIssue({ code: z.ZodIssueCode.custom, path: ['guests'], message: `${cabin.name} sleeps up to ${cabin.maxGuests}` });
        }
        if (ctx.availability && ctx.availability[v.cabin] <= 0) {
          issue.addIssue({ code: z.ZodIssueCode.custom, path: ['cabin'], message: `${cabin.name} is sold out on this mission` });
        }
      });
    case 2:
      return guestStepSchema.superRefine((v, issue) => {
        const dob = new Date(`${v.dateOfBirth}T00:00:00Z`);
        if (Number.isNaN(dob.getTime()) || v.dateOfBirth < '1900-01-01') {
          issue.addIssue({ code: z.ZodIssueCode.custom, path: ['dateOfBirth'], message: 'Enter a real date' });
          return;
        }
        if (ctx.launchDate && ageOn(v.dateOfBirth, ctx.launchDate) < MIN_AGE_YEARS) {
          issue.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['dateOfBirth'],
            message: `Guests must be ${MIN_AGE_YEARS} or older on launch day`,
          });
        }
      });
    case 3:
      return confirmStepSchema;
  }
}

/**
 * One form, four schemas: the resolver validates only the current step,
 * so "Continue" can call trigger() without tripping over later steps.
 */
export function stepResolver(getCtx: () => StepContext): Resolver<FormValues> {
  return async (values) => {
    const result = schemaFor(getCtx()).safeParse(values);
    if (result.success) return { values, errors: {} };
    const errors: FieldErrors<FormValues> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof FormValues | undefined;
      if (key && !errors[key]) errors[key] = { type: issue.code, message: issue.message };
    }
    return { values: {}, errors };
  };
}

export function newIdempotencyKey(): string {
  // randomUUID needs a secure context; getRandomValues works everywhere.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b: number) => b.toString(16).padStart(2, '0')).join('');
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
}
