import { z } from 'zod';
import { CABIN_IDS, TIER_IDS, getCabin } from './catalog.js';
import { isCountryCode, normalizePhone } from './countries.js';

/** ISO calendar date, e.g. 2031-03-14 */
const isoDate = z
  .string()
  .min(1, 'Date of birth is required')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD');

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

// Latin letters as printed on the passport, accents allowed ("José", "Müller", "Anne-Marie O'Neil Jr.").
// Cyrillic, CJK etc. are rejected: the flight manifest goes to the launch provider in Latin script.
const NAME_RE = /^[A-Za-zÀ-ÖØ-öø-ɏ][A-Za-zÀ-ÖØ-öø-ɏ .'-]*$/;
const personName = (label: string) => trimmed(1, 80, label).regex(NAME_RE, 'Use Latin letters, as in your passport');

export const missionStepSchema = z.object({
  missionId: z.string().min(1, 'Choose a mission date'),
  tier: z.enum(TIER_IDS, { errorMap: () => ({ message: 'Choose a mission tier' }) }),
});

export const cabinStepSchema = z.object({
  cabin: z.enum(CABIN_IDS, { errorMap: () => ({ message: 'Choose a cabin' }) }),
  guests: z.coerce
    .number({ invalid_type_error: 'Choose the number of guests' })
    .int()
    .min(1, 'At least one guest')
    .max(4, 'At most four guests'),
});

export const guestStepSchema = z.object({
  firstName: personName('First name'),
  lastName: personName('Last name'),
  email: trimmed(1, 254, 'Email').toLowerCase().email('Enter a valid email address'),
  // International format; validated against the country's numbering plan and stored as E.164.
  phone: trimmed(6, 32, 'Phone').transform((value, ctx) => {
    const e164 = normalizePhone(value);
    if (!e164) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Enter a valid number for the selected country' });
      return z.NEVER;
    }
    return e164;
  }),
  dateOfBirth: isoDate,
  // ISO 3166-1 alpha-2, e.g. "EE"
  nationality: z.string({ required_error: 'Choose your nationality' }).refine(isCountryCode, 'Choose your nationality'),
  notes: z.string().trim().max(1000, 'Keep notes under 1000 characters').optional().default(''),
});

export const confirmStepSchema = z.object({
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'Please accept the reservation terms' }),
  }),
});

/** Minimum age at the moment of launch. */
export const MIN_AGE_YEARS = 18;

export function ageOn(dateOfBirth: string, onDate: string): number {
  const [by, bm, bd] = dateOfBirth.split('-').map(Number) as [number, number, number];
  const [y, m, d] = onDate.split('-').map(Number) as [number, number, number];
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age -= 1;
  return age;
}

/** The body the client POSTs to /api/reservations. */
export const reservationRequestSchema = missionStepSchema
  .merge(cabinStepSchema)
  .merge(guestStepSchema)
  .merge(confirmStepSchema)
  .superRefine((value, ctx) => {
    const cabin = getCabin(value.cabin);
    if (value.guests > cabin.maxGuests) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['guests'],
        message: `${cabin.name} sleeps up to ${cabin.maxGuests} guest${cabin.maxGuests > 1 ? 's' : ''}`,
      });
    }
    const dob = new Date(`${value.dateOfBirth}T00:00:00Z`);
    if (Number.isNaN(dob.getTime()) || dob.toISOString().slice(0, 10) !== value.dateOfBirth) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dateOfBirth'], message: 'Enter a real date' });
    } else if (value.dateOfBirth < '1900-01-01') {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dateOfBirth'], message: 'Enter a real date' });
    }
  });

export type ReservationRequest = z.infer<typeof reservationRequestSchema>;
export type ReservationInput = z.input<typeof reservationRequestSchema>;

export interface MissionDTO {
  id: string;
  code: string;
  launchDate: string;
  returnDate: string;
  /** Remaining cabins per type on this mission. */
  availability: Record<(typeof CABIN_IDS)[number], number>;
}

export interface ReservationDTO {
  reference: string;
  status: 'held';
  missionCode: string;
  launchDate: string;
  tier: (typeof TIER_IDS)[number];
  cabin: (typeof CABIN_IDS)[number];
  guests: number;
  totalEur: number;
  depositEur: number;
  firstName: string;
  email: string;
  createdAt: string;
}

export interface ApiErrorBody {
  error: {
    code: 'VALIDATION_FAILED' | 'NOT_FOUND' | 'SOLD_OUT' | 'CONFLICT' | 'RATE_LIMITED' | 'INTERNAL';
    message: string;
    /** Field path → message, for VALIDATION_FAILED. */
    fields?: Record<string, string>;
  };
}

/** 10% refundable deposit to hold a seat. */
export const DEPOSIT_RATE = 0.1;
export function depositFor(totalEur: number): number {
  return Math.round(totalEur * DEPOSIT_RATE);
}
