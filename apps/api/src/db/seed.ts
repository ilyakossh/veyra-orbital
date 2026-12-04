import { sql } from 'drizzle-orm';
import type { Db } from './client.js';
import { missions } from './schema.js';

/** The 2031 launch manifest. Idempotent: safe to run on every boot. */
export const MISSION_MANIFEST = [
  { code: 'VO-31A', launchDate: '2031-03-14', returnDate: '2031-03-21' },
  { code: 'VO-31B', launchDate: '2031-05-09', returnDate: '2031-05-16' },
  { code: 'VO-31C', launchDate: '2031-07-04', returnDate: '2031-07-11' },
  { code: 'VO-31D', launchDate: '2031-09-19', returnDate: '2031-09-26' },
  { code: 'VO-31E', launchDate: '2031-11-21', returnDate: '2031-11-28' },
] as const;

export async function seedMissions(db: Db): Promise<void> {
  await db
    .insert(missions)
    .values([...MISSION_MANIFEST])
    .onConflictDoUpdate({
      target: missions.code,
      set: { launchDate: sql`excluded.launch_date`, returnDate: sql`excluded.return_date` },
    });
}
