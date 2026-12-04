import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MissionDTO } from '@veyra/shared';
import { createApp } from './app.js';
import { connect, type DbHandle } from './db/client.js';
import { seedMissions } from './db/seed.js';

let handle: DbHandle;
let app: ReturnType<typeof createApp>;
let mission: MissionDTO;

const key = () => randomUUID().replaceAll('-', '');

function body(overrides: Record<string, unknown> = {}) {
  return {
    missionId: mission.id,
    tier: 'zenith',
    cabin: 'aurora',
    guests: 2,
    firstName: 'Ada',
    lastName: 'Lindqvist',
    email: `ada+${randomUUID().slice(0, 8)}@example.com`,
    phone: '+372 5555 0100',
    dateOfBirth: '1980-06-01',
    nationality: 'Estonian',
    notes: '',
    acceptTerms: true,
    ...overrides,
  };
}

beforeEach(async () => {
  handle = await connect({ pgliteDir: 'memory://' });
  await seedMissions(handle.db);
  app = createApp({ db: handle.db, reservationRateLimit: 1000 });
  const res = await request(app).get('/api/missions');
  mission = res.body.missions[0];
});

afterEach(async () => {
  await handle.close();
});

describe('GET /api/missions', () => {
  it('lists the manifest with full availability', async () => {
    const res = await request(app).get('/api/missions').expect(200);
    expect(res.body.missions).toHaveLength(5);
    expect(res.body.missions[0]).toMatchObject({ code: 'VO-31A', availability: { meridian: 4, aurora: 3, solstice: 1 } });
  });
});

describe('POST /api/reservations', () => {
  it('creates a reservation and prices it on the server', async () => {
    const res = await request(app).post('/api/reservations').set('Idempotency-Key', key()).send(body()).expect(201);
    expect(res.body.reservation).toMatchObject({
      status: 'held',
      missionCode: 'VO-31A',
      totalEur: 720_000 * 2 + 85_000,
      depositEur: 152_500,
    });
    expect(res.body.reservation.reference).toMatch(/^VO-[A-Z0-9]{6}$/);

    const after = await request(app).get('/api/missions');
    expect(after.body.missions[0].availability.aurora).toBe(2);
  });

  it('ignores a client-supplied price', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Idempotency-Key', key())
      .send({ ...body(), totalEur: 1 })
      .expect(201);
    expect(res.body.reservation.totalEur).toBe(1_525_000);
  });

  it('returns field errors for invalid input', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Idempotency-Key', key())
      .send(body({ email: 'nope', cabin: 'meridian', guests: 3 }))
      .expect(422);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
    expect(res.body.error.fields).toHaveProperty('email');
  });

  it('rejects guests under 18 on launch day', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Idempotency-Key', key())
      .send(body({ dateOfBirth: '2013-03-15' })) // VO-31A launches 2031-03-14
      .expect(422);
    expect(res.body.error.fields.dateOfBirth).toMatch(/18/);
  });

  it('requires an Idempotency-Key', async () => {
    await request(app).post('/api/reservations').send(body()).expect(422);
  });

  it('replays the same request instead of double-booking', async () => {
    const k = key();
    const payload = body();
    const first = await request(app).post('/api/reservations').set('Idempotency-Key', k).send(payload).expect(201);
    const second = await request(app).post('/api/reservations').set('Idempotency-Key', k).send(payload).expect(200);
    expect(second.body.reservation.reference).toBe(first.body.reservation.reference);

    const after = await request(app).get('/api/missions');
    expect(after.body.missions[0].availability.aurora).toBe(2);
  });

  it('refuses a reused key with a different body', async () => {
    const k = key();
    await request(app).post('/api/reservations').set('Idempotency-Key', k).send(body()).expect(201);
    const res = await request(app).post('/api/reservations').set('Idempotency-Key', k).send(body()).expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('refuses a second reservation for the same email and mission', async () => {
    const email = 'twice@example.com';
    await request(app).post('/api/reservations').set('Idempotency-Key', key()).send(body({ email })).expect(201);
    const res = await request(app)
      .post('/api/reservations')
      .set('Idempotency-Key', key())
      .send(body({ email: 'TWICE@example.com', cabin: 'meridian', guests: 1 }))
      .expect(409);
    expect(res.body.error.fields.email).toBeDefined();
  });

  it('never sells more cabins than exist, even under concurrent requests', async () => {
    // One Solstice suite per mission; fire five bookings at once.
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post('/api/reservations').set('Idempotency-Key', key()).send(body({ cabin: 'solstice', guests: 4 })),
      ),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe('SOLD_OUT');
  });

  it('rejects an unknown mission', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Idempotency-Key', key())
      .send(body({ missionId: randomUUID() }))
      .expect(422);
    expect(res.body.error.fields.missionId).toBeDefined();
  });

  it('handles malformed JSON', async () => {
    await request(app)
      .post('/api/reservations')
      .set('Idempotency-Key', key())
      .set('Content-Type', 'application/json')
      .send('{"oops"')
      .expect(422);
  });
});

describe('GET /api/reservations/:reference', () => {
  it('looks up a reservation by reference', async () => {
    const created = await request(app).post('/api/reservations').set('Idempotency-Key', key()).send(body());
    const ref = created.body.reservation.reference as string;
    const res = await request(app).get(`/api/reservations/${ref.toLowerCase()}`).expect(200);
    expect(res.body.reservation.reference).toBe(ref);
  });

  it('404s on unknown references', async () => {
    await request(app).get('/api/reservations/VO-ZZZZZZ').expect(404);
    await request(app).get('/api/reservations/garbage').expect(404);
  });
});
