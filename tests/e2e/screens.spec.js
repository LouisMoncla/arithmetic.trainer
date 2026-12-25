// Home, Review, Stats (its sections and old links) and keyboard navigation.
const { test, expect } = require('@playwright/test');
const { NOW, openApp, tick, startSelected, answerCurrent, dayKey, endRound, jump, statsLevel } = require('./helpers');

test('old links and keys land inside Train @smoke', async ({ page }) => {
  await openApp(page, null);
  for (const [from, to] of [['road', 'train/arith/road'], ['finance', 'train/fin'], ['finance/practice', 'train/fin/practice'],
    ['finance/method', 'train/fin/method'], ['matrices', 'train/tricks/matrices']]) {
    await page.goto(page.url().replace(/#.*$/, '') + '#' + from);
    await expect(page).toHaveURL(new RegExp('#' + to + '$'));
    await expect(page.getByRole('link', { name: 'Train', exact: true }).first()).toHaveAttribute('aria-current', 'page');
  }
  for (const [key, to] of [['c', 'train/arith/road'], ['q', 'train/fin'], ['x', 'train/tricks/matrices'], ['n', 'learn'], ['a', 'stats'], ['s', 'stats'], ['l', 'learn'], ['p', 'play'], ['r', 'train'], ['t', 'today']]) {
    await page.goto(page.url().replace(/#.*$/, '') + '#train');
    await page.keyboard.press(key);
    await expect(page, key).toHaveURL(new RegExp('#' + to + '$'));
  }
});

test('play: five rows; a click starts a mode; Arithmetic links here and to Road to 60', async ({ page }) => {
  await openApp(page);
  const rows = page.locator('[data-testid="play-modes"] .mode');
  await expect(rows.locator('.nm')).toHaveText(['Zetamac', 'Tables', 'Foundations', 'Interview sim', 'Custom']);
  await page.locator('.mode[data-mode="P2"]').click();
  await tick(page, 3100);
  await expect(page.getByTestId('game-question')).not.toHaveText(/^[123]$/);
  await page.keyboard.press('Escape');
  await page.keyboard.press('r');
  await page.goto(page.url().replace(/#.*$/, '#train/arith'));
  await expect(page.getByTestId('skill-modes').locator('.nm')).toHaveText(['Free play', 'Road to 60']);
  await page.getByRole('button', { name: /Free play/ }).click();
  await expect(page).toHaveURL(/#play$/);
  await page.getByRole('link', { name: 'Road to 60' }).click();
  await expect(page).toHaveURL(/#train\/arith\/road$/);
  await expect(page.getByTestId('road-title')).toHaveText('Today’s session');
});

function tablesHistory(count) {
  const facts = [];
  for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) facts.push(['mul', a, b]);
  for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) facts.push(['div', a, b]);
  const questions = [];
  facts.slice(0, count).forEach(([op, a, b]) => questions.push({ op, a, b, timeMs: 1500, wrongAttempts: 0 }, { op, a, b, timeMs: 1500, wrongAttempts: 0 }));
  return [{ id: 'seed-tables', startedAt: new Date(NOW.getTime() - 86400000).toISOString(), mode: 'TABLES', score: 30, settings: { duration: 60 }, questions }];
}
const savedModes = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('arithmeticTrainer.v1')).rounds.map((r) => r.mode));

const playOneAndSave = async (page) => {
  await startSelected(page);
  await answerCurrent(page);
  await endRound(page, 121000);
  await expect(page.getByTestId('end-score')).toHaveText('1');
  return (await savedModes(page)).pop();
};

test('play: the Zetamac toggle picks 60 or 120 s, saves the old mode ids, and is remembered @smoke', async ({ page }) => {
  await openApp(page);
  await expect(page.getByTestId('play-choice-NORMAL120')).toHaveAttribute('aria-pressed', 'true');   // 120 s first
  await page.getByTestId('play-choice-P3').click();                                                  // only changes the choice
  await expect(page.getByTestId('play-modes')).toBeVisible();
  await expect(page.getByTestId('game-timer')).toBeHidden();
  await page.reload();
  await expect(page.getByTestId('play-choice-P3')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('button.mode').first()).toHaveAttribute('data-mode', 'P3');
  expect(await playOneAndSave(page)).toBe('P3');
});

test('play: Tables starts not weighted whatever the history, and the weighted choice is remembered', async ({ page }) => {
  await openApp(page, 'play', { rounds: tablesHistory(187) });
  await expect(page.getByTestId('play-choice-TABLES')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  expect(await playOneAndSave(page)).toBe('TABLES');
  await tick(page, 500);   // end-screen keys arm after 400 ms
  await page.keyboard.press('h');
  await expect(page.getByTestId('play-modes')).toBeVisible();
  await page.getByTestId('play-choice-WTABLES').click();
  await page.reload();
  await expect(page.getByTestId('play-choice-WTABLES')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  expect(await playOneAndSave(page)).toBe('WTABLES');
});

test('review: V cycles the heatmap views and the URL follows', async ({ page }) => {
  await openApp(page, 'stats/facts');
  await expect(page.getByRole('button', { name: 'Combined', pressed: true })).toBeVisible();
  await page.keyboard.press('v');
  await expect(page.getByRole('button', { name: 'Multiplication', pressed: true })).toBeVisible();
  await expect(page).toHaveURL(/#stats\/facts\/mul$/);
  await page.keyboard.press('v');
  await expect(page).toHaveURL(/#stats\/facts\/div$/);
  await expect(page.getByTestId('heatmap-cell-div-7-8')).toHaveAttribute('aria-label', /^56 ÷ 7 = 8/);

  // The view is deep-linkable.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Division', pressed: true })).toBeVisible();
});

test('stats: a day link (old session link too), A from the end screen, and arrow keys between days', async ({ page }) => {
  const yesterday = new Date(NOW); yesterday.setDate(NOW.getDate() - 1);
  await openApp(page, 'session/' + dayKey(yesterday), { history: true });
  await expect(page).toHaveURL(new RegExp('#stats/day/' + dayKey(yesterday) + '$'));
  // the day's last round decides the mode: the zetamac session ends on Interview-ready
  await expect(page.getByTestId('stats-day')).toContainText('Zetamac 120 s, day 1 of practice');

  // Play one Interview-ready round today, then A on the end screen opens today in that mode.
  await page.keyboard.press('p');
  await expect(page.getByTestId('play-modes')).toBeVisible();
  await startSelected(page);
  await answerCurrent(page);
  await page.clock.fastForward(121000);   // one jump to the end of the clock instead of every 50 ms tick
  await expect(page.getByTestId('end-score')).toHaveText('1');
  await tick(page, 500);
  await page.keyboard.press('a');
  await expect(page).toHaveURL(new RegExp('#stats/day/' + dayKey(NOW) + '$'));
  await expect(page.getByTestId('stats-day')).toContainText('day 2 of practice, today');

  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('stats-day')).toContainText('day 1 of practice');
  await expect(page).toHaveURL(new RegExp('#stats/day/' + dayKey(yesterday) + '$'));
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('stats-day')).toContainText('day 2 of practice');
});

test('keyboard: the skip link comes first and moves focus to the content', async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page).not.toHaveURL(/#main/);
});

test('keyboard: ? opens the shortcut list and Esc closes it', async ({ page }) => {
  await openApp(page);
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

