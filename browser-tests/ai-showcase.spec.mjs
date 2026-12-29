import { expect, test } from '@playwright/test';

test('visitors can run, download and repeat a real same-origin technical check', async ({ page }) => {
  await page.goto('/ai/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Goed voor mensen.Helder voor AI.');
  await page.getByRole('button', { name: 'Start technische controle' }).click();
  await expect(page.getByRole('status')).toContainText('38 van 38 controles in orde.');
  await expect(page.locator('#check-results li')).toHaveCount(38);
  await expect(page.locator('.result-state.fail')).toHaveCount(0);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON-rapport' }).click();
  const download = await downloadEvent;
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const report = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  expect(report.summary).toEqual({ passed: 38, failed: 0, total: 38 });
  expect(report.target).toBe('http://127.0.0.1:4173');
  await page.getByRole('button', { name: 'Voer de controle opnieuw uit' }).click();
  await expect(page.getByRole('status')).toContainText('38 van 38 controles in orde.');
  await expect(page.locator('#check-results li')).toHaveCount(38);
});

test('errors remain visible and keyboard access works', async ({ page }) => {
  await page.route('**/llms.txt', (route) => route.fulfill({ status: 404, body: 'Not found', contentType: 'text/plain' }));
  await page.goto('/ai/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Ga naar de inhoud' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Start technische controle' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('1 aandachtspunt.');
  await expect(page.locator('.result-state.fail')).toHaveCount(1);
  await expect(page.locator('#check-results')).toContainText('HTTP 404; verwacht 200.');
});

for (const width of [320, 768, 1440]) test(`layout stays readable at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.goto('/ai/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `output/ai-showcase-${width}.png`, fullPage: true });
});

test('explanation and source links work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/ai/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Met JavaScript kun je de technische controle starten.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start technische controle' })).toBeHidden();
  await page.getByRole('link', { name: 'Open llms.txt' }).click();
  await expect(page.locator('body')).toContainText('# MNRV');
  await context.close();
});
