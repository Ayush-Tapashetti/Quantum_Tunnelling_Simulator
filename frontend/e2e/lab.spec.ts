import { expect, test } from '@playwright/test';

const num = async (loc: import('@playwright/test').Locator) => Number(await loc.innerText());

test('opens on the live lab and shows T, R and a passing validation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await expect(page.getByTestId('validation-status')).toHaveText('PASS');
  const T = await num(page.getByTestId('readout-T'));
  const R = await num(page.getByTestId('readout-R'));
  expect(Math.abs(T + R - 1)).toBeLessThan(1e-3);
});

test('keyboard on the energy handle changes T and flips the classical verdict', async ({ page }) => {
  await page.goto('/');
  const handle = page.getByRole('slider', { name: 'Energy E (drag on plot)' });
  await expect(handle).toBeVisible();
  await expect(page.getByTestId('classical-T')).toHaveText('T = 0');
  const before = await num(page.getByTestId('readout-T'));
  await handle.focus();
  for (let i = 0; i < 5; i++) await handle.press('Shift+ArrowUp');
  expect(await num(page.getByTestId('readout-T'))).toBeGreaterThan(before);
  for (let i = 0; i < 60; i++) await handle.press('Shift+ArrowUp');
  await expect(page.getByTestId('classical-T')).toHaveText('T = 1');
});

test('dragging the energy line with the mouse updates the readout', async ({ page }) => {
  await page.goto('/');
  const handle = page.getByRole('slider', { name: 'Energy E (drag on plot)' });
  const b = await handle.boundingBox();
  if (!b) throw new Error('no handle box');
  const before = await num(page.getByTestId('readout-T'));
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y - 60, { steps: 8 });
  await page.mouse.up();
  expect(await num(page.getByTestId('readout-T'))).not.toBe(before);
});

test('preset keys and the method drawer work', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await page.keyboard.press('2');
  await expect(page.getByRole('slider', { name: 'Gap w (drag on plot)' })).toBeVisible();
  await page.keyboard.press('3');
  await expect(page.getByRole('slider', { name: 'Bias ΔV (drag on plot)' })).toBeVisible();
  await page.keyboard.press('m');
  await expect(page.getByRole('complementary', { name: 'Numerical method' })).toBeVisible();
});

test('unknown path shows the not-found view', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.getByText('404: no such path')).toBeVisible();
});
