import type { ApiErrorBody, MissionDTO, ReservationDTO, ReservationRequest } from '@veyra/shared';

const BASE = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorBody['error']['code'] | 'NETWORK',
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'We could not reach mission control. Check your connection and try again.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (body as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, err?.code ?? 'INTERNAL', err?.message ?? 'Something went wrong.', err?.fields);
  }
  return body as T;
}

export const api = {
  missions: () => request<{ missions: MissionDTO[] }>('/api/missions').then((r) => r.missions),
  reserve: (input: ReservationRequest, idempotencyKey: string) =>
    request<{ reservation: ReservationDTO }>('/api/reservations', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(input),
    }).then((r) => r.reservation),
};
