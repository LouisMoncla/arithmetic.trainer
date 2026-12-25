// The play loop: the highest-risk behaviour, since every saved statistic comes from it.
const { test, expect } = require('@playwright/test');
const { openApp, tick, solve, startSelected, answerBox, answerCurrent, rounds, endRound , jump } = require('./helpers');

// The interview sim is the Numerical test skill's only mode: key 1 there starts it.
const interview = async (page) => { await page.evaluate(() => { location.hash = '#train/numtest'; }); await expect(page.getByTestId('skill-modes')).toBeVisible(); await page.keyboard.press('1'); await tick(page, 3100); };

test.describe('Zetamac round', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await page.keyboard.press('2'); // Tables
    await startSelected(page);
  });

  test('accepts a correct answer as soon as it is typed, without Enter', async ({ page }) => {
    const first = await answerCurrent(page);
    await expect(page.getByTestId('game-score')).toHaveText('Score: 1');
    await expect(answerBox(page)).toHaveValue('');
    await expect(page.getByTestId('game-question')).not.toHaveText(first);
  });

  test('counts one wrong attempt per distinct full-length wrong value', async ({ page }) => {
    const shown = (await page.getByTestId('game-question').textContent()).trim();
    const right = String(solve(shown));
    const wrongA = right.length === 1 ? (right === '9' ? '8' : '9') : '9'.repeat(right.length);
    const wrongB = right.length === 1 ? (right === '7' ? '6' : '7') : '8'.repeat(right.length);
    const box = answerBox(page);
    await box.fill(wrongA);
    await box.fill('');
    await box.fill(wrongA);   // same wrong value again: not counted twice
    await box.fill('');
    await box.fill(wrongB);   // a different wrong value: counted
    await box.fill('');
    await box.pressSequentially(right);
    await expect(page.getByTestId('game-score')).toHaveText('Score: 1');
    await endRound(page, 61000);
    await expect(page.getByTestId('end-score')).toBeVisible();
    const last = (await rounds(page)).at(-1);
    expect(last.questions[0].shown).toBe(shown);
    expect(last.questions[0].wrongAttempts).toBe(2);
  });

  test('when time runs out the round is saved with the unanswered question', async ({ page }) => {
    await answerCurrent(page);
    await expect(page.getByTestId('game-score')).toHaveText('Score: 1');
    await answerCurrent(page);
    await expect(page.getByTestId('game-score')).toHaveText('Score: 2');
    await endRound(page, 61000);

    await expect(page.getByTestId('end-score')).toHaveText('2');
    await expect(page.getByRole('button', { name: /Play again/ })).toBeVisible();
    const last = (await rounds(page)).at(-1);
    expect(last.mode).toBe('TABLES');
    expect(last.score).toBe(2);
    expect(last.questions).toHaveLength(3);
    expect(last.questions[2].unanswered).toBe(true);

    // It survives a reload (localStorage).
    await page.reload();
    expect((await rounds(page)).at(-1).id).toBe(last.id);
  });

  test('the end screen has a summary first, then the detailed analysis', async ({ page }) => {
    for (let i = 0; i < 3; i++) { await tick(page, 1200); await answerCurrent(page); }
    await expect(page.getByTestId('game-score')).toHaveText('Score: 3');
    await endRound(page, 61000);

    await expect(page.getByTestId('end-score')).toHaveText('3');
    await expect(page.getByTestId('stat-accuracy')).toContainText('100%');
    await expect(page.getByTestId('stat-rank')).toContainText('First round in this mode');
    await expect(page.getByTestId('end-takeaways').getByRole('listitem').first()).toContainText('first round in this mode');
    await expect(page.getByRole('heading', { name: 'Through the round' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Time spread' })).toBeVisible();
    // Every question, including the one left unanswered when time ran out.
    const all = page.getByTestId('end-all-questions');
    await expect(all.getByRole('row')).toHaveCount(1 + 4);
    await expect(all.getByRole('row').last()).toContainText('Not answered');
  });

  test('Esc stops the round and saves nothing', async ({ page }) => {
    const before = (await rounds(page)).length;
    await answerCurrent(page);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('play-modes')).toBeVisible();
    expect((await rounds(page)).length).toBe(before);
  });

  test('Enter on the end screen plays again with the same mode', async ({ page }) => {
    await endRound(page, 61000);
    await expect(page.getByTestId('end-score')).toBeVisible();
    await tick(page, 500); // keys are ignored for 400 ms after time runs out
    await page.keyboard.press('Enter');
    await tick(page, 3100);
    await expect(page.getByTestId('game-question')).toBeVisible();
    await page.keyboard.press('Escape');
  });
});

test.describe('Interview round', () => {
  test('Enter submits, Tab skips, and nothing shows until the end', async ({ page }) => {
    await openApp(page);
    await interview(page);

    await expect(page.getByTestId('game-count')).toHaveText('1 / 80');
    await answerBox(page).fill('0');          // never a correct interview answer
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('game-score')).toHaveText('');   // nothing gives the answer away
    await expect(page.getByTestId('game-count')).toHaveText('2 / 80');

    await page.keyboard.press('Tab');          // skip: no points either way
    await expect(page.getByTestId('game-count')).toHaveText('3 / 80');
    await page.keyboard.press('Escape');
  });
});

test('a typed round started with skip: Tab saves the question as skipped, without the option it does nothing', async ({ page }) => {
  await openApp(page);
  const run = async (skip) => {
    await page.evaluate((skip) => {
      const AT = window.AT, s = AT.Generator.modeSettings('P2');
      AT.Game.startZetamac({ mode: 'P2', settings: s, duration: 60, countdown: false, skip,
        generator: AT.Generator.makeGenerator(s, AT.Generator.mulberry32(1)), onEnd: (r) => { window.lastRound = r; }, onAbort() {} });
    }, skip);
    await page.keyboard.press('Tab');
    await tick(page, 61000);
    return page.evaluate(() => ({ qs: window.lastRound.questions, tally: window.AT.Stats.tally(window.lastRound) }));
  };
  const on = await run(true);
  expect(on.qs[0]).toMatchObject({ skipped: true, unanswered: true });
  expect(on.tally).toMatchObject({ skipped: 1, wrong: 0, net: 0 });
  const off = await run(false);
  expect(off.qs.some((q) => q.skipped)).toBe(false);
});

test('net score from a real saved interview round matches the round’s own score', async ({ page }) => {
  await openApp(page);
  await interview(page);
  for (let i = 0; i < 3; i++) { await answerBox(page).fill('0'); await page.keyboard.press('Enter'); }
  await page.keyboard.press('Tab');
  await jump(page, 481000);
  const r = await page.evaluate(() => { const r = window.AT.data.rounds[0]; return { score: r.score, tally: window.AT.Stats.tally(r, r.settings.negMark) }; });
  expect(r.tally).toMatchObject({ right: 0, wrong: 3, skipped: 1, open: 1 });
  expect(r.tally.net).toBe(r.score);
});
