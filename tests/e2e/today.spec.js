const { test, expect } = require('@playwright/test');
const { openApp, NOW, tick, jump, answerCurrent, rounds } = require('./helpers');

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
  await jump(page, 361000); await tick(page, 500);
  // a net round keeps its end screen until Enter
  await expect(page.getByTestId('end-next')).toContainText('last block');
  await expect(page.getByTestId('end-all-questions')).toBeVisible();
  await expect(page.getByRole('button', { name: /Play again/ })).toHaveCount(0);
  await page.keyboard.press('Enter');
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
  await jump(page, 121000); await tick(page, 500);
  await expect(page.getByTestId('proba-all-questions')).toContainText('Skipped');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#today$/);
  expect((await rounds(page)).map((r) => r.today && r.today.block)).toEqual([undefined, 2, 3]);
});

// Every block with Enter: start the round, skip one question, let the clock run out, until the summary shows.
const running = (page) => page.evaluate(() => window.AT.Game.active || !!document.querySelector('[data-testid="proba-question"]'));
const playAll = async (page) => {
  for (let i = 0; i < 20; i++) {
    if (await page.getByTestId('today-summary').count()) return;
    // Enter on Today starts a round; after a net round, Enter on its end screen already has
    if (!(await running(page))) {
      await expect(page.getByTestId('today-start')).toBeVisible();
      await tick(page, 500);
      await page.keyboard.press('Enter');
    }
    // a probability sprint starts after a page change: wait for the round itself before spending its clock
    await expect.poll(() => running(page)).toBe(true);
    await tick(page, 3100);
    await page.keyboard.press('Tab');
    await jump(page, 481000); await tick(page, 500);
    if (await page.getByRole('button', { name: /Continue the session/ }).count()) await page.keyboard.press('Enter');
  }
  throw new Error('the session never finished');
};
const missed = () => ({ id: 'm1', startedAt: new Date(NOW.getTime() - 86400000).toISOString(), mode: 'TABLES', score: 1, settings: { duration: 60 },
  questions: [{ op: 'mul', a: 7, b: 8, shown: '7 × 8', answer: 56, wrongAttempts: 1, timeMs: 900 }] });

test('20 minutes: warm-up, two skills and the review all play through, and a later round is extra', async ({ page }) => {
  await openApp(page, null, { rounds: [missed()] });
  await expect(plan(page)).toHaveCount(5);
  await playAll(page);
  const saved = (await rounds(page)).slice(1);
  expect([...new Set(saved.map((r) => r.today.block))]).toEqual([0, 1, 2, 3, 4]);
  const review = saved[saved.length - 1];
  expect(review).toMatchObject({ mode: 'INTERVIEW', settings: { review: true, count: 1 } });
  // Stats lists the shorter block and the review as their own modes
  await page.goto(page.url().replace(/#.*$/, '#stats/mode/INTERVIEW-short'));
  await expect(page.getByTestId('stats-chart')).toBeVisible();
  await expect(page.locator('main')).toContainText('Numerical block');
  await page.goto(page.url().replace(/#.*$/, '#train/arith'));
  await expect(page.getByTestId('play-modes')).toBeVisible();
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  await jump(page, 121000);
  const last = (await rounds(page)).pop();
  expect(last.extra).toBe(true);
  expect(last.today).toBeUndefined();
});

test('30 minutes ends with the weekly test and the 120 s benchmark', async ({ page }) => {
  await openApp(page, null);
  await page.getByRole('button', { name: '30 min' }).click();
  await page.locator('h1').click();   // leave the button, so Enter starts the session
  await playAll(page);
  const saved = await rounds(page);
  expect(saved[saved.length - 1]).toMatchObject({ mode: 'NORMAL120', today: { kind: 'benchmark' } });
  expect(saved[saved.length - 2]).toMatchObject({ mode: 'INTERVIEW', today: { kind: 'test' }, settings: { count: 80 } });
});

test('leaving a probability block half way does not count it or pull you back', async ({ page }) => {
  await openApp(page, 'today');
  await page.evaluate(() => { const K = window.AT.UI.kit; K.expectRound({ budget: 20, block: 2, kind: 'skill' }, 'learn'); K.ui.autoSprint = 120; K.go('learn', 'proba'); });
  await expect(page.getByTestId('proba-question')).toBeVisible();
  await page.keyboard.press('Tab');
  await page.getByRole('link', { name: 'Stats', exact: true }).first().click();
  await tick(page, 100);
  await expect(page).toHaveURL(/#stats$/);
  expect((await rounds(page)).every((r) => !r.today)).toBe(true);
});

test('an estimate shows the accepted range under the question', async ({ page }) => {
  await openApp(page, 'train/numtest');
  await page.keyboard.press('1');
  await tick(page, 3100);
  const seen = [];
  for (let i = 0; i < 5; i++) {
    const mag = (await page.getByTestId('game-question').textContent()).startsWith('≈');
    seen.push(mag);
    if (mag) await expect(page.getByTestId('game-tolerance')).toContainText('within ±5% counts');
    else await expect(page.getByTestId('game-tolerance')).toBeHidden();
    await page.keyboard.press('Tab');
  }
  expect(seen.filter(Boolean)).toHaveLength(1);
});

test('Enter on a net round’s end screen starts the next block, and Esc there comes back to Today', async ({ page }) => {
  await openApp(page, 'today');
  await page.evaluate(() => { const K = window.AT.UI.kit; K.expectRound({ budget: 20, block: 3, kind: 'skill' }, 'learn'); K.ui.autoSprint = 120; K.go('learn', 'proba'); });
  await expect(page.getByTestId('proba-question')).toBeVisible();
  await page.keyboard.press('Tab');
  await jump(page, 121000); await tick(page, 500);
  await expect(page.getByTestId('end-next')).toContainText('Next: Warm-up: weighted tables');
  await page.keyboard.press('Enter');
  await tick(page, 3100);
  expect(await page.evaluate(() => window.AT.Game.active)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#today$/);
  await expect(page.getByTestId('today-start')).toBeVisible();
});
