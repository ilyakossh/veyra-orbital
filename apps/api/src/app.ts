import fs from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import express, { type Request } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Logger } from 'pino';
import { z } from 'zod';
import { reservationRequestSchema, type ApiErrorBody } from '@veyra/shared';
import type { Db } from './db/client.js';
import { HttpError, errorHandler } from './lib/errors.js';
import { createReservation, getReservation, listMissions, ping } from './services/reservations.js';

export interface AppOptions {
  db: Db;
  logger?: Logger;
  /** Built web client to serve (production single-service deploy). */
  staticDir?: string;
  /** Allowed origin for CORS when the web app is hosted elsewhere. */
  corsOrigin?: string;
  /** Requests per minute per IP on POST /api/reservations. */
  reservationRateLimit?: number;
}

const idempotencyKeySchema = z
  .string({ required_error: 'Idempotency-Key header is required' })
  .regex(/^[A-Za-z0-9_-]{16,128}$/, 'Idempotency-Key must be 16–128 URL-safe characters');

const tooMany: ApiErrorBody = {
  error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a minute and try again.' },
};

export function createApp(opts: AppOptions) {
  const { db } = opts;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Railway / Cloudflare sit in front of us

  if (opts.logger) {
    app.use(
      pinoHttp({
        logger: opts.logger,
        autoLogging: { ignore: (r) => r.url === '/api/health' || !r.url?.startsWith('/api') },
        // Keep logs lean and free of PII: no headers, no bodies.
        serializers: {
          req: (r) => ({ id: r.id, method: r.method, url: r.url }),
          res: (r) => ({ statusCode: r.statusCode }),
        },
      }),
    );
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          workerSrc: ["'self'", 'blob:'],
        },
      },
    }),
  );
  app.use(compression());

  if (opts.corsOrigin) {
    const origin = opts.corsOrigin;
    app.use('/api', (req, res, next) => {
      if (req.headers.origin === origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      }
      if (req.method === 'OPTIONS') return void res.sendStatus(204);
      next();
    });
  }

  app.use('/api', express.json({ limit: '16kb' }));

  const api = express.Router();

  api.get('/health', async (_req, res) => {
    await ping(db);
    res.json({ ok: true });
  });

  api.get('/missions', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ missions: await listMissions(db) });
  });

  api.post(
    '/reservations',
    rateLimit({
      windowMs: 60_000,
      limit: opts.reservationRateLimit ?? 10,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, res) => void res.status(429).json(tooMany),
    }),
    async (req: Request, res) => {
      const key = idempotencyKeySchema.safeParse(req.get('Idempotency-Key'));
      if (!key.success) {
        throw new HttpError('VALIDATION_FAILED', key.error.issues[0]!.message);
      }
      const input = reservationRequestSchema.parse(req.body);
      const { reservation, replayed } = await createReservation(db, input, key.data);
      res.status(replayed ? 200 : 201).json({ reservation });
    },
  );

  api.get('/reservations/:reference', async (req, res) => {
    const ref = z.string().regex(/^VO-[A-Z0-9]{6}$/i).safeParse(req.params.reference);
    if (!ref.success) throw new HttpError('NOT_FOUND', 'No reservation with that reference.');
    res.json({ reservation: await getReservation(db, ref.data) });
  });

  api.use((_req, _res) => {
    throw new HttpError('NOT_FOUND', 'No such endpoint.');
  });

  app.use('/api', api);

  if (opts.staticDir && fs.existsSync(opts.staticDir)) {
    const dir = opts.staticDir;
    app.use(
      '/assets',
      express.static(path.join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }),
    );
    app.use(express.static(dir, { maxAge: '1h', index: false }));
    // SPA fallback
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(dir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
