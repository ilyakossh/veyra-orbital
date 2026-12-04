import type { ErrorRequestHandler } from 'express';
import type { ApiErrorBody } from '@veyra/shared';
import { ZodError } from 'zod';

type Code = ApiErrorBody['error']['code'];

const STATUS: Record<Code, number> = {
  VALIDATION_FAILED: 422,
  NOT_FOUND: 404,
  SOLD_OUT: 409,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

export class HttpError extends Error {
  constructor(
    readonly code: Code,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
  get status() {
    return STATUS[this.code];
  }
}

export function zodToFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    fields[key] ??= issue.message;
  }
  return fields;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    err = new HttpError('VALIDATION_FAILED', 'Some details need attention.', zodToFields(err));
  }
  // Malformed JSON from express.json()
  if (err?.type === 'entity.parse.failed') {
    err = new HttpError('VALIDATION_FAILED', 'Request body is not valid JSON.');
  }
  if (err instanceof HttpError) {
    const body: ApiErrorBody = { error: { code: err.code, message: err.message, fields: err.fields } };
    res.status(err.status).json(body);
    return;
  }
  req.log?.error({ err }, 'unhandled error');
  const body: ApiErrorBody = { error: { code: 'INTERNAL', message: 'Something went wrong on our side.' } };
  res.status(500).json(body);
};
