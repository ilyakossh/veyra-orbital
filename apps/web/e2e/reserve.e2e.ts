import { expect, test, type Page } from '@playwright/test';

async function openFlow(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Reserve a seat' }).first().click();
  await expect(page.getByRole('heading', { name: 'Choose your mission' })).toBeVisible();
}

async function next(page: Page) {
  await page.getByRole('button', { name: /continue/i }).click();
}

test('books a seat end to end against the real API', async ({ page }, info) => {
  await openFlow(page);

  // 1 · Mission
  await page.locator('label').filter({ hasText: '14 March' }).click();
  await next(page);

  // 2 · Cabin
  await expect(page.getByRole('heading', { name: 'Choose your cabin' })).toBeVisible();
  await page.locator('label').filter({ hasText: 'Meridian' }).click();
  await next(page);

  // 3 · Guest: validation first
  await expect(page.getByRole('heading', { name: 'Who is flying?' })).toBeVisible();
  await page.getByLabel('First name').fill('Илья');
  await next(page);
  await expect(page.getByText('Use Latin letters, as in your passport')).toBeVisible();

  await page.getByLabel('First name').fill('Ada');
  await page.getByLabel('Last name').fill('Lindqvist');
  await page.getByLabel('Email').fill(`ada+${info.project.name}@example.test`);
  // Typing an international number picks the country by itself.
  await page.getByRole('textbox', { name: 'Phone' }).fill('+37255550100');
  await expect(page.getByText('EE +372')).toBeVisible();
  await page.getByLabel('Date of birth').fill('1984-02-29');
  await page.getByLabel('Nationality').selectOption('EE');
  await next(page);

  // 4 · Confirm
  await expect(page.getByRole('heading', { name: /review/i })).toBeVisible();
  await expect(page.getByText('+372 5555 0100')).toBeVisible();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /hold my seat/i }).click();

  // Success, with a reference that the API can look up.
  await expect(page.getByRole('heading', { name: /see you in orbit, ada/i })).toBeVisible();
  const reference = (await page.getByText(/^VO-[A-Z0-9]{6}$/).textContent())!.trim();
  const res = await page.request.get(`/api/reservations/${reference}`);
  expect(res.ok()).toBe(true);
  expect((await res.json()).reservation).toMatchObject({ cabin: 'meridian', totalEur: 720_000 });
});

test('a retried POST with the same idempotency key never double-books', async ({ request }, info) => {
  const missions = (await (await request.get('/api/missions')).json()).missions as { id: string }[];
  const body = {
    missionId: missions[1]!.id,
    tier: 'horizon',
    cabin: 'meridian',
    guests: 1,
    firstName: 'Grace',
    lastName: 'Hopper',
    email: `grace+${info.project.name}@example.test`,
    phone: '+1 212 555 0100',
    dateOfBirth: '1980-01-01',
    nationality: 'US',
    acceptTerms: true,
  };
  const headers = { 'Idempotency-Key': `e2e-${Date.now()}` };
  const first = await request.post('/api/reservations', { data: body, headers });
  const retry = await request.post('/api/reservations', { data: body, headers });
  expect(first.status()).toBe(201);
  expect(retry.status()).toBe(200);
  expect((await retry.json()).reservation.reference).toBe((await first.json()).reservation.reference);
});
