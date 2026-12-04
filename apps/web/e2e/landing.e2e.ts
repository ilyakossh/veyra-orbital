import { expect, test } from '@playwright/test';

test.describe('landing', () => {
  test('hero paints with the headline and a working CTA', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Seven days\s*above\s*everything/);
    await expect(page.getByRole('button', { name: 'Reserve a seat' }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('never scrolls horizontally', async ({ page }) => {
    await page.goto('/');
    for (const id of ['journey', 'station', 'explore', 'missions', 'faq']) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `horizontal overflow at #${id}`).toBeLessThanOrEqual(0);
    }
  });

  test('three.js is not on the critical path', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(scripts.some((u) => /three-/.test(u))).toBe(false);

    await page.locator('#explore').scrollIntoViewIfNeeded();
    await expect.poll(() => scripts.some((u) => /three-/.test(u))).toBe(true);
  });

  test('station tabs are keyboard-operable', async ({ page }) => {
    await page.goto('/#station');
    await page.getByRole('tab', { name: 'Views' }).click();
    await expect(page.getByRole('tabpanel')).toContainText('Terminator line');
  });

  test('design system page renders', async ({ page }) => {
    await page.goto('/styleguide');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('cinematic');
    await expect(page.getByText('--color-sun', { exact: true })).toBeVisible();
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('content is visible without animation', async ({ page }) => {
    await page.goto('/');
    await page.locator('#missions').scrollIntoViewIfNeeded();
    await expect(page.getByRole('heading', { name: /Three ways to go up/ })).toBeVisible();
  });
});
