---
name: booking-api
description: Change the reservation API, database schema or shared validation without breaking money, capacity or idempotency guarantees. Use for any change in apps/api or packages/shared/src/schemas.ts.
---

# Booking API changes

## Invariants (never break)
1. **Money is integer euros**, computed on the server from `packages/shared/src/catalog.ts`. A price from the client is ignored.
2. **No overbooking.** The capacity check runs inside the transaction, after `SELECT … FOR UPDATE` on the mission row.
3. **Idempotency.** Every POST needs an `Idempotency-Key`. Same key and same body → 200 replay; same key, different body → 409.
4. **One held reservation per email per mission**, enforced by a partial unique index, not only in code.
5. **No PII in logs.** The pino serializers log only method, URL and status.

## Workflow
1. Change the Zod schema in `packages/shared/src/schemas.ts` first. The form and the API both use it.
2. `npm run build -w @veyra/shared`
3. Schema change → edit `apps/api/src/db/schema.ts`, then `npm run db:generate -w @veyra/api`, and commit the SQL migration.
4. Add or adjust tests in `apps/api/src/app.test.ts`. They run against real Postgres (PGlite), so test the real SQL:
   - happy path, plus a 422 with field paths for each new validation rule;
   - for any change near capacity: the concurrency test (parallel POSTs, exactly one 201).
5. Map new server errors to a form field and step in `apps/web/src/reserve/form.ts` (`FIELD_STEP`), so the guest lands on the right field.
6. `npm run typecheck && npm test`
