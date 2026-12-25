// The Play page (free play) and the double-Esc regression.
const { test, expect } = require('@playwright/test');
const { openApp, tick, jump, rounds, answerCurrent, answerBox, NOW } = require('./helpers');

test('a round started on Play is never Today’s and never extra, and Play again stays free', async ({ page }) => {
  // a finished 10-minute session today: any other round would be tagged extra
  const done = [0, 1, 2].map((block) => ({ id: 't' + block, startedAt: new Date(NOW.getTime() - 3600000 + block * 1000).toISOString(),
    mode: block === 0 ? 'WTABLES' : block === 1 ? 'P3' : 'INTERVIEW', score: 1, settings: { duration: 60 }, questions: [], today: { budget: 10, block, kind: 'warmup' } }));
  await openApp(page, 'play', { rounds: done });
  await expect(page.locator('nav[aria-label="Main"] a')).toHaveText(['Play', 'Today', 'Train', 'Learn', 'Stats']);
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  await jump(page, 121000); await tick(page, 500);
  await page.keyboard.press('Enter');          // Play again
  await tick(page, 3100);
  await jump(page, 121000); await tick(page, 500);
  const mine = (await rounds(page)).slice(3);
  expect(mine.map((r) => r.mode)).toEqual(['NORMAL120', 'NORMAL120']);
  for (const r of mine) { expect(r.today).toBeUndefined(); expect(r.extra).toBeUndefined(); }
  await page.keyboard.press('h');
  await expect(page).toHaveURL(/#play$/);
});

test('Esc pressed twice at once climbs two levels', async ({ page }) => {
  await openApp(page, 'stats/day/2026-10-20', { history: true });
  await expect(page.getByTestId('stats-day')).toBeVisible();
  // two keys before the page can redraw: day → mode → overview
  await page.evaluate(() => {
    const esc = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    esc(); esc();
  });
  await expect(page.getByTestId('overview-headline')).toBeVisible();
  await expect(page).toHaveURL(/#stats$/);
});

test('every Play row and every trick plays a round that is saved under its own mode @smoke', async ({ page }) => {
  await openApp(page, 'play');
  // the trick rounds are left to run out: an unanswered round is saved too, and their questions are not plain sums
  const playOne = async (launch, answer = true) => {
    await launch();
    await tick(page, 3100);
    if (answer) await answerCurrent(page);
    await jump(page, 481000); await tick(page, 500);
    await expect(page.getByTestId('end-score')).toBeVisible();
  };
  // by way of another tab, so the page is drawn afresh even when the last round left the same address
  // the Play tab, clicked straight from a Play end screen, whose address it already is
  const tab = (name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
  // Zetamac, Tables (both), Foundations, Custom
  for (const [row, choice] of [['zetamac'], ['weighted'], ['weighted', 'WTABLES'], ['P2'], ['CUSTOM']]) {
    await tab('Play');
    await expect(page.getByTestId('play-modes')).toBeVisible();
    if (choice) await page.locator(`[data-choice="${choice}"]`).click();
    await playOne(async () => {
      await page.locator(`button.mode[data-key="${row}"]`).click();
      if (row === 'CUSTOM') await page.getByRole('button', { name: 'Start custom round' }).click();
    });
  }
  for (const id of ['squares', 'percent', 'mixed', 'combi']) {
    await tab('Train');
    await page.getByTestId('train-card-tricks').getByRole('link').click();
    await playOne(() => page.locator(`[data-open="${id}"]`).click(), false);
  }
  expect((await rounds(page)).map((r) => r.mode)).toEqual(['NORMAL120', 'TABLES', 'WTABLES', 'P2', 'CUSTOM', 'SQUARES', 'PERCENT', 'TRICKS', 'COMBI']);
});

test('the interview sim from Play: wrong answers and a skip give the saved net score, and H goes back to Play @smoke', async ({ page }) => {
  await openApp(page, 'play');
  await page.keyboard.press('4');
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  for (let i = 0; i < 3; i++) { await answerBox(page).fill('0'); await page.keyboard.press('Enter'); }
  await page.keyboard.press('Tab');
  await jump(page, 481000); await tick(page, 500);
  await expect(page.getByTestId('end-all-questions')).toBeVisible();
  const r = await page.evaluate(() => { const r = window.AT.data.rounds[0]; return { round: r, tally: window.AT.Stats.tally(r, r.settings.negMark) }; });
  expect(r.tally).toMatchObject({ right: 0, wrong: 3, skipped: 1 });
  expect(r.tally.net).toBe(r.round.score);
  expect([r.round.mode, r.round.today, r.round.extra]).toEqual(['INTERVIEW', undefined, undefined]);
  await page.keyboard.press('h');
  await expect(page.getByTestId('play-modes')).toBeVisible();
});
