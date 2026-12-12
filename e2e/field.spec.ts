import { expect, test } from '@playwright/test';
test.use({ viewport: { width: 375, height: 812 } });
test('field filters, empty recovery and search at 375px', async ({ page }) => {
  await page.goto('/pt/raids/');
  const bar = page.locator('.field-filters');
  await expect(bar).toHaveCSS('position', 'sticky');
  await bar.locator(':scope > button').click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await page.locator('#global-search input').fill('machamp');
  await expect(page.locator('a[href="/pt/dex/machamp/"]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#global-search')).not.toBeVisible();
  await page.locator('nav[aria-label="Primary navigation"] button').nth(1).click();
  await page.locator('.field-filters > button').click();
  await page.locator('dialog[open] input').first().fill('zzzzzzzzz');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page.locator('tbody tr').first()).toBeVisible();
});
test('weekly fallback clipboard, language and theme', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('blocked')) } });
    document.execCommand = () => true;
  });
  await page.goto('/pt/semana/?utm_source=field');
  await page.locator('[data-copy-text]').first().click();
  await expect(page.locator('#copy-status')).toContainText('copiada');
  await page.locator('[data-theme-toggle]').first().click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.locator('[data-locale-switch]').click();
  await expect(page).toHaveURL(/en\/week\/?\?utm_source=field/);
  await expect(page.locator('html')).toHaveClass(/dark/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('blocked clipboard reports failure and analytics stay absent', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
    document.execCommand = () => false;
  });
  await page.goto('/en/week/');
  await page.locator('[data-copy-text]').first().click();
  await expect(page.locator('#copy-status')).toContainText('Unable to copy');
  await expect(page.locator('#consent, script[src*="consent.js"]')).toHaveCount(0);
});
test('weekly shell opens offline after a successful installation', async ({ page, context }) => {
  await page.goto('/pt/semana/');
  await expect(page.locator('#cache-confirmation')).toBeVisible({ timeout: 15000 });
  await context.setOffline(true);
  await page.goto('/en/week/');
  await expect(page.locator('[data-copy-text]').first()).toBeVisible();
});
