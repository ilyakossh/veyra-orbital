import { createHash, randomInt } from 'node:crypto';
import { and, asc, count, eq, sql } from 'drizzle-orm';
import {
  CABINS,
  MIN_AGE_YEARS,
  ageOn,
  depositFor,
  getCabin,
  quoteTotalEur,
  type CabinId,
  type MissionDTO,
  type ReservationDTO,
  type ReservationRequest,
} from '@veyra/shared';
import type { Db } from '../db/client.js';
import { missions, reservations, type Mission, type Reservation } from '../db/schema.js';
import { HttpError } from '../lib/errors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// No 0/O/1/I/L — references get read out over the phone.
const REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export function generateReference(): string {
  let out = 'VO-';
  for (let i = 0; i < 6; i++) out += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return out;
}

/** Stable hash of the validated request, independent of key order. */
export function hashRequest(input: ReservationRequest): string {
  const canonical = JSON.stringify(input, Object.keys(input).sort());
  return createHash('sha256').update(canonical).digest('hex');
}

function emptyAvailability(): Record<CabinId, number> {
  return Object.fromEntries(CABINS.map((c) => [c.id, c.unitsPerMission])) as Record<CabinId, number>;
}

export async function listMissions(db: Db): Promise<MissionDTO[]> {
  const rows = await db.select().from(missions).orderBy(asc(missions.launchDate));
  const taken = await db
    .select({ missionId: reservations.missionId, cabin: reservations.cabin, n: count() })
    .from(reservations)
    .where(eq(reservations.status, 'held'))
    .groupBy(reservations.missionId, reservations.cabin);

  return rows.map((m) => {
    const availability = emptyAvailability();
    for (const t of taken) {
      if (t.missionId === m.id) availability[t.cabin] = Math.max(0, availability[t.cabin] - t.n);
    }
    return { id: m.id, code: m.code, launchDate: m.launchDate, returnDate: m.returnDate, availability };
  });
}

function toDTO(r: Reservation, m: Pick<Mission, 'code' | 'launchDate'>): ReservationDTO {
  return {
    reference: r.reference,
    status: 'held',
    missionCode: m.code,
    launchDate: m.launchDate,
    tier: r.tier,
    cabin: r.cabin,
    guests: r.guests,
    totalEur: r.totalEur,
    depositEur: r.depositEur,
    firstName: r.firstName,
    email: r.email,
    createdAt: r.createdAt.toISOString(),
  };
}

/** Postgres unique_violation, unwrapping Drizzle's error wrapper if present. */
function uniqueViolation(err: unknown): string | null {
  const e = err as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
  const pg = e?.code === '23505' ? e : e?.cause?.code === '23505' ? e.cause : null;
  if (!pg) return null;
  return pg.constraint ?? 'unknown';
}

async function findByIdempotencyKey(db: Db, key: string) {
  const [row] = await db
    .select({ r: reservations, m: { code: missions.code, launchDate: missions.launchDate } })
    .from(reservations)
    .innerJoin(missions, eq(missions.id, reservations.missionId))
    .where(eq(reservations.idempotencyKey, key))
    .limit(1);
  return row;
}

export interface CreateResult {
  reservation: ReservationDTO;
  /** true when this was a retry of a request we already processed. */
  replayed: boolean;
}

export async function createReservation(
  db: Db,
  input: ReservationRequest,
  idempotencyKey: string,
): Promise<CreateResult> {
  const requestHash = hashRequest(input);

  const replay = async (): Promise<CreateResult | null> => {
    const prior = await findByIdempotencyKey(db, idempotencyKey);
    if (!prior) return null;
    if (prior.r.requestHash !== requestHash) {
      throw new HttpError('CONFLICT', 'This idempotency key was already used for a different reservation.');
    }
    return { reservation: toDTO(prior.r, prior.m), replayed: true };
  };

  const prior = await replay();
  if (prior) return prior;

  if (!UUID_RE.test(input.missionId)) {
    throw new HttpError('VALIDATION_FAILED', 'Some details need attention.', { missionId: 'Unknown mission' });
  }

  try {
    return await db.transaction(async (tx) => {
      // Lock the mission row: concurrent bookings for the same mission serialise here,
      // so the capacity check below cannot be raced into an overbooking.
      const [mission] = await tx
        .select()
        .from(missions)
        .where(eq(missions.id, input.missionId))
        .for('update');
      if (!mission) {
        throw new HttpError('VALIDATION_FAILED', 'Some details need attention.', { missionId: 'Unknown mission' });
      }

      if (ageOn(input.dateOfBirth, mission.launchDate) < MIN_AGE_YEARS) {
        throw new HttpError('VALIDATION_FAILED', 'Some details need attention.', {
          dateOfBirth: `Guests must be ${MIN_AGE_YEARS} or older on launch day`,
        });
      }

      const cabin = getCabin(input.cabin);
      const [held] = await tx
        .select({ n: count() })
        .from(reservations)
        .where(
          and(
            eq(reservations.missionId, mission.id),
            eq(reservations.cabin, input.cabin),
            eq(reservations.status, 'held'),
          ),
        );
      if ((held?.n ?? 0) >= cabin.unitsPerMission) {
        throw new HttpError('SOLD_OUT', `${cabin.name} cabins on ${mission.code} have just sold out.`);
      }

      const totalEur = quoteTotalEur(input.tier, input.cabin, input.guests);
      const [row] = await tx
        .insert(reservations)
        .values({
          reference: generateReference(),
          missionId: mission.id,
          tier: input.tier,
          cabin: input.cabin,
          guests: input.guests,
          totalEur,
          depositEur: depositFor(totalEur),
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone,
          dateOfBirth: input.dateOfBirth,
          nationality: input.nationality,
          notes: input.notes,
          idempotencyKey,
          requestHash,
        })
        .returning();

      return { reservation: toDTO(row!, mission), replayed: false };
    });
  } catch (err) {
    const constraint = uniqueViolation(err);
    if (constraint === 'reservations_idempotency_key_uq') {
      // Lost a race with an identical retry — answer with the winner.
      const raced = await replay();
      if (raced) return raced;
    }
    if (constraint === 'reservations_mission_email_active_uq') {
      throw new HttpError('CONFLICT', 'There is already a reservation for this email on this mission.', {
        email: 'Already reserved on this mission',
      });
    }
    throw err;
  }
}

export async function getReservation(db: Db, reference: string): Promise<ReservationDTO> {
  const [row] = await db
    .select({ r: reservations, m: { code: missions.code, launchDate: missions.launchDate } })
    .from(reservations)
    .innerJoin(missions, eq(missions.id, reservations.missionId))
    .where(eq(reservations.reference, reference.toUpperCase()))
    .limit(1);
  if (!row) throw new HttpError('NOT_FOUND', 'No reservation with that reference.');
  return toDTO(row.r, row.m);
}

/** Used by the health check. */
export async function ping(db: Db): Promise<void> {
  await db.execute(sql`select 1`);
}
