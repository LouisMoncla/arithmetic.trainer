const { test, expect } = require('@playwright/test');
const { openApp, NOW } = require('./helpers');

test('an interview round saved before this layout keeps its score and says it is old scoring @smoke', async ({ page }) => {
  const q = { op: 'iv', type: 'int', shown: '12 × 13', answer: 156, answerText: '156', given: '156', correct: true, skipped: false, timeMs: 2000, wrongAttempts: 0, keys: ['iv-int'] };
  const old = { id: 'old-iv', startedAt: new Date(NOW.getTime() - 86400000).toISOString(), mode: 'INTERVIEW', score: 33, settings: { duration: 480, count: 80, negMark: 1 }, questions: [q] };
  await openApp(page, 'stats/round/old-iv', { rounds: [old] });
  await expect(page.getByTestId('end-score')).toHaveText('33');
  await expect(page.getByTestId('old-scoring')).toBeVisible();
});

test('phone width: no page scrolls sideways @smoke', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // every table fact answered, so the facts heatmap is full
  const questions = [];
  for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) for (const op of ['mul', 'div']) {
    questions.push({ op, a, b, shown: a + ' × ' + b, answer: a * b, timeMs: 1000 + a * b * 20, wrongAttempts: 0 });
  }
  const full = { id: 'full', startedAt: new Date(NOW.getTime() - 86400000).toISOString(), mode: 'TABLES', score: 30, settings: { duration: 60 }, questions };
  await openApp(page, null, { rounds: [full] });
  const fits = async (what) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), what).toBe(0);
  for (const h of ['play', 'today', 'train', 'train/arith', 'train/arith/road', 'train/numtest', 'train/tricks', 'train/tricks/matrices', 'train/fin', 'train/fin/method',
    'learn', 'learn/proba', 'learn/la2', 'learn/taylor', 'learn/linalg', 'learn/linalg/method', 'stats', 'stats/facts', 'stats/facts/div', 'settings']) {
    await page.goto(page.url().replace(/#.*$/, '') + '#' + h);
    await expect(page.locator('main h1').first()).toBeAttached();
    await fits(h);
  }
  // one open question, then its feedback
  await page.goto(page.url().replace(/#.*$/, '') + '#learn/proba');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-question')).toBeVisible();
  await fits('a probability question');
  await page.keyboard.press('1');
  await fits('its feedback');
});
