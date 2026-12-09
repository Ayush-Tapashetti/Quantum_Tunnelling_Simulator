import { expect, test } from '@playwright/test';

test('view tabs switch the stage: sweep, convergence, packet', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'T(E)' }).click();
  await expect(page.getByLabel('Transmission versus energy')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'FDM' })).toContainText('ref');
  await page.getByRole('tab', { name: 'T(a)' }).click();
  await expect(page.getByLabel('Transmission versus barrier width')).toBeVisible();
  await page.getByRole('button', { name: 'log T' }).click();
  await expect(page.getByRole('button', { name: 'log T' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('tab', { name: 'Converge' }).click();
  const order = page.getByRole('status').filter({ hasText: 'fitted order' });
  await expect(order).toBeVisible();
  const txt = await order.innerText();
  const o = Number(/fitted order\s+([\d.]+)/.exec(txt)?.[1]);
  expect(o).toBeGreaterThan(1.6);
  expect(o).toBeLessThan(2.4);
  await page.getByRole('tab', { name: 'Packet' }).click();
  const st = page.getByRole('status').filter({ hasText: 'transmitted' });
  await expect(st).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('packet runs to the end and reports probabilities that add up', async ({ page }) => {
  await page.goto('/?v=packet&p=rect&E=1.5&V=1&a=0.3');
  const st = page.getByRole('status').filter({ hasText: 'transmitted' });
  await page.getByRole('button', { name: '4×' }).click();
  await expect(st).toContainText('done', { timeout: 20000 });
  const t = await st.innerText();
  const val = (k: string) => Number(new RegExp(`${k}\\s+([\\d.]+)`).exec(t)?.[1]);
  const refl = val('reflected');
  const trans = val('transmitted');
  expect(refl + trans).toBeGreaterThan(99);
  expect(refl + trans).toBeLessThan(101);
});

test('URL state hydrates, clamps hostile values and follows the UI', async ({ page }) => {
  await page.goto('/?p=double&E=0.4&V=1.2&a=0.3&w=1&m=1836.15267');
  await expect(page.getByRole('slider', { name: 'Gap w (drag on plot)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Proton' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('1');
  await expect.poll(() => new URL(page.url()).searchParams.get('p')).toBe('rect');
  expect(new URL(page.url()).searchParams.get('m')).toBe('1836.1527');
  await page.goto('/?p=rect&E=999&V=-4&a=zzz&m=0');
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await expect(page.getByTestId('validation-status')).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Energy E' }).first()).toHaveAttribute('aria-valuetext', /^4\.000 /);
});

test('custom layers can be added and removed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await page.keyboard.press('4');
  await expect(page.getByRole('slider', { name: 'height', exact: true }).first()).toBeVisible();
  const before = await page.getByRole('button', { name: /^Remove layer/ }).count();
  await page.getByRole('button', { name: 'add layer' }).click();
  expect(await page.getByRole('button', { name: /^Remove layer/ }).count()).toBe(before + 1);
  await page.getByRole('button', { name: 'Remove layer 1' }).click();
  expect(await page.getByRole('button', { name: /^Remove layer/ }).count()).toBe(before);
  await expect(page.getByTestId('validation-status')).toHaveText(/PASS|WARN/);
});

test('CSV and PNG exports download real files', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('readout-T')).toBeVisible();
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export values as CSV' }).click()]);
  expect(csv.suggestedFilename()).toBe('qts-wavefunction.csv');
  const stream = await csv.createReadStream();
  let body = '';
  for await (const chunk of stream) body += chunk;
  expect(body.split('\n')[0]).toBe('x_nm,V_eV,Re_psi,Im_psi,prob_density');
  expect(body.split('\n').length).toBeGreaterThan(100);
  const [png] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export plot as PNG' }).click()]);
  expect(png.suggestedFilename()).toBe('qts-lab.png');
});

test('Learn page is its own route with demos, glossary and a way back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Learn' }).click();
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('quantum tunneling');
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  await page.getByRole('button', { name: 'step' }).click();
  await page.getByLabel('filter terms').fill('thomas');
  await expect(page.getByText('Thomas algorithm').first()).toBeVisible();
  await page.getByRole('link', { name: /lab$/ }).first().click();
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await page.goto('/learn');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('works offline after the first load (service worker)', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0);
  await page.reload(); // now controlled by the service worker
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('readout-T')).toBeVisible();
  await page.getByRole('link', { name: 'Learn' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await context.setOffline(false);
});
