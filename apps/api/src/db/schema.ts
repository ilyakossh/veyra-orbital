import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { CABIN_IDS, TIER_IDS } from '@veyra/shared';

export const tierEnum = pgEnum('tier', TIER_IDS);
export const cabinEnum = pgEnum('cabin', CABIN_IDS);
export const reservationStatusEnum = pgEnum('reservation_status', ['held', 'cancelled']);

export const missions = pgTable('missions', {
  id: uuid().primaryKey().defaultRandom(),
  /** Public mission code, e.g. VO-31A */
  code: text().notNull().unique(),
  launchDate: date({ mode: 'string' }).notNull(),
  returnDate: date({ mode: 'string' }).notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const reservations = pgTable(
  'reservations',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Human-friendly reference shown to the guest, e.g. VO-7KQ2MX */
    reference: text().notNull().unique(),
    missionId: uuid()
      .notNull()
      .references(() => missions.id, { onDelete: 'restrict' }),
    tier: tierEnum().notNull(),
    cabin: cabinEnum().notNull(),
    guests: integer().notNull(),
    // Money as integer euros — never floats.
    totalEur: integer().notNull(),
    depositEur: integer().notNull(),
    firstName: text().notNull(),
    lastName: text().notNull(),
    email: text().notNull(),
    phone: text().notNull(),
    dateOfBirth: date({ mode: 'string' }).notNull(),
    nationality: text().notNull(),
    notes: text().notNull().default(''),
    status: reservationStatusEnum().notNull().default('held'),
    /** Client-supplied Idempotency-Key, so a retried POST never double-books. */
    idempotencyKey: text().notNull(),
    /** SHA-256 of the canonical request body, to detect key reuse with a different payload. */
    requestHash: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('reservations_idempotency_key_uq').on(t.idempotencyKey),
    // One active reservation per email per mission.
    uniqueIndex('reservations_mission_email_active_uq')
      .on(t.missionId, t.email)
      .where(sql`${t.status} = 'held'`),
    index('reservations_mission_cabin_idx').on(t.missionId, t.cabin),
    check('reservations_guests_ck', sql`${t.guests} between 1 and 4`),
    check('reservations_total_ck', sql`${t.totalEur} > 0 and ${t.depositEur} > 0`),
  ],
);

export type Mission = typeof missions.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
