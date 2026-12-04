import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MissionDTO } from '@veyra/shared';
import { ReserveProvider, useReserve } from '../lib/reserve-context';
import ReserveDialog from './ReserveDialog';

const missions: MissionDTO[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'VO-31A',
    launchDate: '2031-03-14',
    returnDate: '2031-03-21',
    availability: { meridian: 4, aurora: 3, solstice: 0 },
  },
];

function Opener() {
  const { openReserve } = useReserve();
  useEffect(() => openReserve('horizon'), [openReserve]);
  return null;
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ReserveProvider>
        <Opener />
        <ReserveDialog />
      </ReserveProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/api/missions')) return new Response(JSON.stringify({ missions }), { status: 200 });
    if (url.endsWith('/api/reservations') && init?.method === 'POST') {
      const body = JSON.parse(String(init.body));
      return new Response(
        JSON.stringify({
          reservation: {
            reference: 'VO-7KQ2MX',
            status: 'held',
            missionCode: 'VO-31A',
            launchDate: '2031-03-14',
            tier: body.tier,
            cabin: body.cabin,
            guests: body.guests,
            totalEur: 450_000,
            depositEur: 45_000,
            firstName: body.firstName,
            email: body.email,
            createdAt: new Date().toISOString(),
          },
        }),
        { status: 201 },
      );
    }
    return new Response('{}', { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe('Reserve a seat', () => {
  it('blocks progress until a mission is chosen', async () => {
    const user = setup();
    await screen.findByText(/VO-31A/);
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByText('Choose a mission date')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Choose your mission' })).toBeInTheDocument();
  });

  it('shows sold-out cabins as unavailable', async () => {
    const user = setup();
    await user.click(await screen.findByRole('radio', { name: /14 march/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await screen.findByRole('heading', { name: 'Choose your cabin' });
    expect(screen.getByRole('radio', { name: /solstice/i })).toBeDisabled();
  });

  it('walks all four steps and submits with an idempotency key', async () => {
    const user = setup();
    await user.click(await screen.findByRole('radio', { name: /14 march/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await user.click(await screen.findByRole('radio', { name: /meridian/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await screen.findByRole('heading', { name: 'Who is flying?' });
    await user.type(screen.getByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Last name'), 'Lindqvist');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Phone'), '+372 5555 0100');
    await user.type(screen.getByLabelText('Date of birth'), '2015-01-01');
    await user.selectOptions(screen.getByLabelText('Nationality'), 'EE');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    // Too young on launch day
    expect(await screen.findByText(/18 or older on launch day/i, { selector: '[role=alert]' })).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Date of birth'));
    await user.type(screen.getByLabelText('Date of birth'), '1980-06-01');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await screen.findByRole('heading', { name: /review/i });
    await user.click(screen.getByRole('button', { name: /hold my seat/i }));
    expect(await screen.findByText('Please accept the reservation terms')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /hold my seat/i }));

    expect(await screen.findByText('VO-7KQ2MX')).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect((post[1]!.headers as Record<string, string>)['Idempotency-Key']).toMatch(/^[a-f0-9]{32}$/);
    expect(JSON.parse(String(post[1]!.body))).toMatchObject({
      tier: 'horizon',
      cabin: 'meridian',
      guests: 1,
      phone: '+37255550100',
      nationality: 'EE',
    });
  });

  it('routes server field errors back to the right step', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/api/missions')) return new Response(JSON.stringify({ missions }), { status: 200 });
      if (init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            error: { code: 'CONFLICT', message: 'Already reserved.', fields: { email: 'Already reserved on this mission' } },
          }),
          { status: 409 },
        );
      }
      return new Response('{}', { status: 404 });
    });
    const user = setup();
    await user.click(await screen.findByRole('radio', { name: /14 march/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await user.click(await screen.findByRole('radio', { name: /meridian/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await screen.findByRole('heading', { name: 'Who is flying?' });
    await user.type(screen.getByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Last name'), 'Lindqvist');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Phone'), '+372 5555 0100');
    await user.type(screen.getByLabelText('Date of birth'), '1980-06-01');
    await user.selectOptions(screen.getByLabelText('Nationality'), 'EE');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await user.click(await screen.findByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /hold my seat/i }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Who is flying?' })).toBeInTheDocument());
    expect(await screen.findByText('Already reserved on this mission')).toBeInTheDocument();
  });
});
