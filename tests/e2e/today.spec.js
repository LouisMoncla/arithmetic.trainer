const { test, expect } = require('@playwright/test');
const { openApp, tick, jump, answerCurrent, rounds } = require('./helpers');

const plan = (page) => page.getByTestId('today-plan').locator('.nm');
const play = async (page, ms) => {
  await tick(page, 500);
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  await answerCurrent(page);
  await jump(page, ms); await tick(page, 50);
};

test('10 minutes: three blocks, played one by one, resumed after a reload, then done', async ({ page }) => {
  await openApp(page, null);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Today');
  await expect(page.locator('nav a')).toHaveText(['Today', 'Train', 'Learn', 'Stats']);
  await page.getByRole('button', { name: '10 min' }).click();
  await expect(plan(page)).toHaveText(['Warm-up: weighted tables', 'Warm-up: Zetamac 60 s', 'Numerical test']);
  await page.getByTestId('today-start').click();
  await tick(page, 3100);
  await answerCurrent(page);
  await jump(page, 61000); await tick(page, 50);
  await expect(page).toHaveURL(/#today$/);
  await expect(page.getByTestId('today-last')).toContainText('score 1');
  await expect(page.getByTestId('today-next')).toContainText('Zetamac 60 s');
  await page.reload();
  await expect(plan(page)).toHaveText(['Warm-up: weighted tables', 'Warm-up: Zetamac 60 s', 'Numerical test']);
  await expect(page.getByRole('button', { name: '30 min' })).toBeDisabled();
  await play(page, 61000);
  await expect(page.getByTestId('today-next')).toContainText('Numerical test');
  await tick(page, 500);
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  await page.keyboard.press('Tab');
  await jump(page, 361000); await tick(page, 50);
  await expect(page.getByTestId('today-summary')).toBeVisible();
  const saved = await rounds(page);
  expect(saved.map((r) => r.today.block)).toEqual([0, 1, 2]);
  expect(saved.every((r) => !r.coach)).toBe(true);
  expect(saved[2]).toMatchObject({ mode: 'INTERVIEW', settings: { count: 60, duration: 360 }, skipped: 1, right: 0, wrong: 0, penalty: 1 });
});

test('a round started elsewhere is not a session round, and finance and probability blocks can start', async ({ page }) => {
  await openApp(page, 'train/arith');
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  await jump(page, 121000); await tick(page, 50);
  expect((await rounds(page))[0].today).toBeUndefined();
  await page.evaluate(() => { window.AT.UI.kit.expectRound({ budget: 20, block: 2, kind: 'skill' }, 'today'); window.AT.UI.kit.playFinanceSprint(180); });
  await tick(page, 3100);
  await expect(page.getByTestId('game-timer')).toHaveText('3:00');
  await page.keyboard.press('Tab');
  await jump(page, 181000); await tick(page, 50);
  await expect(page).toHaveURL(/#today$/);
  await page.evaluate(() => { const K = window.AT.UI.kit; K.expectRound({ budget: 20, block: 3, kind: 'skill' }, 'learn'); K.ui.autoSprint = 120; K.go('learn', 'proba'); });
  await expect(page.getByTestId('proba-question')).toBeVisible();
  await page.keyboard.press('Tab');
  await jump(page, 121000); await tick(page, 50);
  await expect(page).toHaveURL(/#today$/);
  expect((await rounds(page)).map((r) => r.today && r.today.block)).toEqual([undefined, 2, 3]);
});
