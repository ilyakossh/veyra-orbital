/**
 * Product catalogue shared by the web client and the API.
 * The API is the source of truth for prices and capacity; the client uses
 * the same constants only for display, so the two can never drift apart.
 */

export const TIER_IDS = ['horizon', 'zenith', 'apogee'] as const;
export type TierId = (typeof TIER_IDS)[number];

export const CABIN_IDS = ['meridian', 'aurora', 'solstice'] as const;
export type CabinId = (typeof CABIN_IDS)[number];

export interface Tier {
  id: TierId;
  name: string;
  tagline: string;
  /** Price per guest in whole euros. Money is never stored as floats. */
  pricePerGuestEur: number;
  nights: number;
  highlights: string[];
}

export interface Cabin {
  id: CabinId;
  name: string;
  areaM2: number;
  maxGuests: number;
  /** Supplement per stay in whole euros, added once per booking. */
  supplementEur: number;
  /** How many of these cabins exist on the station (capacity per mission). */
  unitsPerMission: number;
  description: string;
  features: string[];
}

export const TIERS: readonly Tier[] = [
  {
    id: 'horizon',
    name: 'Horizon',
    tagline: 'The essential week above the world.',
    pricePerGuestEur: 450_000,
    nights: 7,
    highlights: [
      'Seven nights aboard Veyra Station',
      'Sixteen sunrises every day',
      'Guided spacewalk-window session',
      'Six-week pre-flight programme',
    ],
  },
  {
    id: 'zenith',
    name: 'Zenith',
    tagline: 'More time at the window. More of everything.',
    pricePerGuestEur: 720_000,
    nights: 7,
    highlights: [
      'Everything in Horizon',
      'Private observation-dome hours',
      'Chef-led orbital tasting menu',
      'Personal flight surgeon',
    ],
  },
  {
    id: 'apogee',
    name: 'Apogee',
    tagline: 'The station, on your terms.',
    pricePerGuestEur: 1_150_000,
    nights: 7,
    highlights: [
      'Everything in Zenith',
      'Tethered EVA with a mission specialist',
      'Dedicated crew concierge',
      'Return-capsule window seat',
    ],
  },
] as const;

export const CABINS: readonly Cabin[] = [
  {
    id: 'meridian',
    name: 'Meridian',
    areaM2: 9,
    maxGuests: 1,
    supplementEur: 0,
    unitsPerMission: 4,
    description: 'A quiet single suite with a 60 cm Earth-facing port.',
    features: ['Earth-facing port', 'Sleep cocoon', 'Ambient light wall'],
  },
  {
    id: 'aurora',
    name: 'Aurora',
    areaM2: 14,
    maxGuests: 2,
    supplementEur: 85_000,
    unitsPerMission: 3,
    description: 'Two berths and a wide panoramic window toward the terminator line.',
    features: ['Panoramic window', 'Twin berths', 'Private hygiene module'],
  },
  {
    id: 'solstice',
    name: 'Solstice',
    areaM2: 22,
    maxGuests: 4,
    supplementEur: 240_000,
    unitsPerMission: 1,
    description: 'The only suite with its own cupola. Built for families and close friends.',
    features: ['Private cupola', 'Lounge module', 'Four berths', 'Dedicated steward'],
  },
] as const;

export function getTier(id: TierId): Tier {
  const tier = TIERS.find((t) => t.id === id);
  if (!tier) throw new Error(`Unknown tier: ${id}`);
  return tier;
}

export function getCabin(id: CabinId): Cabin {
  const cabin = CABINS.find((c) => c.id === id);
  if (!cabin) throw new Error(`Unknown cabin: ${id}`);
  return cabin;
}

/** Total in whole euros. Integer arithmetic only. */
export function quoteTotalEur(tierId: TierId, cabinId: CabinId, guests: number): number {
  return getTier(tierId).pricePerGuestEur * guests + getCabin(cabinId).supplementEur;
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}
