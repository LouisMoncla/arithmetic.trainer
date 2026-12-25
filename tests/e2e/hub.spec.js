const { test, expect } = require('@playwright/test');
const { openApp, NOW } = require('./helpers');

test('an interview round saved before this layout keeps its score and says it is old scoring', async ({ page }) => {
  const q = { op: 'iv', type: 'int', shown: '12 × 13', answer: 156, answerText: '156', given: '156', correct: true, skipped: false, timeMs: 2000, wrongAttempts: 0, keys: ['iv-int'] };
  const old = { id: 'old-iv', startedAt: new Date(NOW.getTime() - 86400000).toISOString(), mode: 'INTERVIEW', score: 33, settings: { duration: 480, count: 80, negMark: 1 }, questions: [q] };
  await openApp(page, 'stats/round/old-iv', { rounds: [old] });
  await expect(page.getByTestId('end-score')).toHaveText('33');
  await expect(page.getByTestId('old-scoring')).toBeVisible();
});

test('an old finance question link still opens that question', async ({ page }) => {
  await openApp(page, 'finance/q/risk.expected.loss/7');
  await expect(page).toHaveURL(/#train\/fin\/q\/risk\.expected\.loss\/7$/);
  await expect(page.locator('main')).toContainText('Expected loss?');
});

test('phone width: no page scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, null, { history: true });
  for (const h of ['today', 'train', 'train/arith', 'train/arith/road', 'train/numtest', 'train/tricks', 'train/tricks/matrices', 'train/fin', 'learn', 'stats', 'stats/facts', 'stats/facts/div', 'settings']) {
    await page.goto(page.url().replace(/#.*$/, '') + '#' + h);
    await expect(page.locator('main h1').first()).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), h).toBe(0);
  }
});
