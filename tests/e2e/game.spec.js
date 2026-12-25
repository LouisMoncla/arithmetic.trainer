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

  test('when time runs out the round is saved with the unanswered question @smoke', async ({ page }) => {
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
  test('Enter submits, Tab skips, and nothing shows until the end @smoke', async ({ page }) => {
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

