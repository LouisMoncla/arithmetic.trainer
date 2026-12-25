// The Linear algebra II theory deck (js/decks/la2.js): in the Learn menu under its own section, the hub opens, and it fits a phone.
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('Linear algebra II theory is in the Learn menu, its hub opens with its 71 cards and no script error', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await openApp(page, 'learn');
  await expect(page.getByRole('heading', { name: 'Linear algebra II', exact: true })).toBeVisible();
  await expect(page.getByTestId('learn-lesson-la2')).toContainText('71 cards');
  await page.getByTestId('learn-lesson-la2').click();
  await expect(page).toHaveURL(/#learn\/la2$/);
  await expect(page.getByTestId('proba-title')).toContainText('Linear algebra II');
  await expect(page.locator('main')).toContainText('Kernel lemma and Bézout');
  expect(errors).toEqual([]);
});

for (const [w, h] of [[390, 844], [1100, 700]]) {
  test(`the theory deck hub fits at ${w} px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openApp(page, 'learn/la2');
    await expect(page.getByTestId('proba-title')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
}
