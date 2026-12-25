// Stats in three levels: the overview (readable in 5 seconds), one mode, one day or round. Esc goes back up.
const { test, expect } = require('@playwright/test');
const { NOW, openApp, dayKey, statsLevel } = require('./helpers');
const { richHistory } = require('./stats-history');

test('D opens the detail; groups are collapsed; Benchmark only filters Interview-ready to block 6; Esc goes back', async ({ page }) => {
  const rounds = richHistory(NOW);
  // one Interview-ready round outside Road to 60, today, far above the rest
  rounds.push({ id: 'outside', startedAt: new Date(NOW.getTime() - 3600000).toISOString(), mode: 'NORMAL120', score: 99, settings: { duration: 120 }, questions: [] });
  await openApp(page, 'stats', { rounds });
  await expect(page.getByTestId('overview-more')).toBeVisible();   // D means the detail only once the overview is drawn (before, it is the drill)
  await page.keyboard.press('d');
  await expect(page).toHaveURL(/#stats\/mode\/NORMAL120$/);
  const modes = page.getByTestId('stats-modes');
  await expect(modes.getByRole('button', { name: 'Zetamac 120 s', pressed: true })).toBeVisible();
  for (const g of ['drills', 'other']) await expect(page.getByTestId('stats-group-' + g)).toHaveJSProperty('open', false);
  await expect(modes.getByRole('button', { name: 'Squares' })).toBeHidden();
  await expect(page.getByTestId('stat-stats-best')).toContainText('all 120 s rounds');
  await expect(page.getByTestId('stat-stats-best')).toContainText('99');

  await page.getByTestId('stats-bench').getByRole('button', { name: 'Benchmark only' }).click();
  await expect(page.getByTestId('stats-bench').getByRole('button', { name: 'Benchmark only', pressed: true })).toBeVisible();
  await expect(page.getByTestId('stat-stats-best')).toContainText('benchmark rounds');
  await expect(page.getByTestId('stat-stats-best')).not.toContainText('99');

  // the other groups open on demand; a grouped mode shows inside its open group
  await page.getByTestId('stats-group-other').locator('summary').click();
  await modes.getByRole('button', { name: 'Squares' }).click();
  await expect(modes.getByRole('button', { name: 'Squares', pressed: true })).toBeVisible();
  await expect(page.getByTestId('stats-group-other')).toHaveJSProperty('open', true);
  // details are closed until asked for
  await expect(page.getByTestId('stats-d-weak')).toHaveCount(0);   // tricks have no drill targets
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#stats$/);
  await expect(page.getByTestId('overview-headline')).toBeVisible();
});

test('a day from the chart or the calendar, a round from its score; Esc climbs back level by level @smoke', async ({ page }) => {
  await openApp(page, 'stats/mode/P3', { rounds: richHistory(NOW) });
  const yesterday = new Date(NOW); yesterday.setDate(NOW.getDate() - 1);
  // the chart: Enter on the focused chart opens the last day shown
  await page.getByTestId('stats-chart').locator('svg.chart').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp('#stats/day/' + dayKey(yesterday) + '$'));
  await expect(page.getByTestId('stats-day')).toContainText('Zetamac 60 s, day');
  await expect(page.getByTestId('day-scores').locator('li')).toHaveCount(4);   // the 4 Speed rounds of the coach session
  await expect(page.getByTestId('stats-day')).toContainText('First-try accuracy');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#stats\/mode\/P3$/);
  await statsLevel(page, 'mode');

  // the calendar, then a score: the round as its end screen read then
  await page.getByTestId('stats-calendar').locator('.cal-d.on').last().click();
  const chip = page.getByTestId('day-scores').locator('a').first();
  const score = (await chip.textContent()).trim();
  await chip.click();
  await expect(page).toHaveURL(/#stats\/round\//);
  await expect(page.getByTestId('stats-round').getByTestId('end-score')).toHaveText(score);
  await expect(page.getByTestId('end-takeaways')).toBeVisible();
  await expect(page.getByTestId('end-all-questions')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play again' })).toHaveCount(0);   // read-only: no end-screen actions
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(new RegExp('#stats/day/' + dayKey(yesterday) + '$'));
  await statsLevel(page, 'day');   // drawn, so the next Esc reaches the day level
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#stats\/mode\/P3$/);
  await statsLevel(page, 'mode');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#stats$/);
  await statsLevel(page, 'overview');
});

test('Road to 60 drills have their own modes in Stats, × ÷ mixes grouped under one entry', async ({ page }) => {
  await openApp(page, 'stats/mode/R60-cross', { rounds: richHistory(NOW) });
  const modes = page.getByTestId('stats-modes');
  await expect(page.getByTestId('stats-group-drills')).toHaveJSProperty('open', true);   // the mode shown is inside
  await expect(modes.getByRole('button', { name: 'Cross-100 subtraction', pressed: true })).toBeVisible();
  await expect(page.getByTestId('stats-chart').locator('svg.chart')).toHaveCount(1);
  await expect(page).toHaveURL(/#stats\/mode\/R60-cross$/);
  // the old one-mode link with a date opens that day
  const yesterday = dayKey(new Date(NOW.getTime() - 86400000));
  await page.goto(page.url().replace(/#.*$/, '#stats/P3/' + yesterday));
  await expect(page).toHaveURL(new RegExp('#stats/day/' + yesterday + '$'));
  await expect(page.getByTestId('stats-day')).toContainText('Zetamac 60 s, day');
});
