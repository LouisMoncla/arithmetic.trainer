// Matrix reflexes: targets and states on the page, "Drill my 5 weakest" and "Replay my misses".
const { test, expect } = require('@playwright/test');
const { openApp, rounds, endRound } = require('./helpers');
const LA = require('../../js/linalg.js');

async function current(page) {
  const el = page.getByTestId('la-question');
  await expect(el).toBeVisible();
  const step = await el.getAttribute('data-step');
  return LA.make(await el.getAttribute('data-drill'), Number(await el.getAttribute('data-seed')), step === null ? undefined : Number(step));
}
const typed = (q) => (q.kind === 'poly' ? q.answerText : q.kind === 'rats' ? q.answer.map((r) => r[0] + '/' + r[1]).join(' ') : q.answer === 'n' ? 'n' : q.answer.join(' '));
async function solve(page, q) {
  if (q.kind === 'yn') await page.keyboard.press(q.answer);
  else if (q.kind === 'choice') await page.keyboard.press(String(q.answer + 1));
  else await page.getByTestId('la-answer').fill(typed(q));
}

// A sprint on eig2 only with two wrong answers, then back to the page.
async function twoMisses(page) {
  await openApp(page, 'learn/linalg');
  await page.getByTestId('la-none').click();   // keeps map only…
  await page.getByTestId('la-drill-eig2').click(); await page.getByTestId('la-drill-map').click();   // …so switch it for eig2
  await page.getByTestId('la-start-60').click();
  const seeds = [];
  for (let i = 0; i < 2; i++) {
    const q = await current(page); seeds.push(q.seed);
    await page.getByTestId('la-answer').fill('100 100');
    await page.getByTestId('la-answer').press('Enter');
    await page.keyboard.press('Enter');
  }
  await endRound(page, 61000);
  await page.getByRole('button', { name: /Back to the drills/ }).click();
  return seeds;
}

test('the table shows each drill\'s target, how often you were within it, and its state', async ({ page }) => {
  await twoMisses(page);
  const row = page.getByTestId('la-table').locator('tr[data-drill="eig2"]');
  await expect(row.locator('td').nth(4)).toHaveText('15 s');
  await expect(row.locator('td').nth(5)).toContainText('%');
  await expect(page.getByTestId('la-state-eig2')).toHaveText('weak');   // 2 answers, none right
  await expect(page.getByTestId('la-state-rank')).toHaveText('not seen');
});

test('Replay my misses: the same questions, in order, with no clock; it ends after the last; the count drops to 0', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await expect(page.getByTestId('la-replay')).toBeDisabled();
  const seeds = await twoMisses(page);
  await expect(page.getByTestId('la-replay')).toContainText('Replay my misses (2)');
  await page.getByTestId('la-replay').click();
  await expect(page.getByTestId('la-timer')).toHaveCount(0);
  for (let i = 0; i < 2; i++) {
    const q = await current(page);
    expect(q.seed).toBe(seeds[i]);   // oldest first, exactly the questions that were missed
    await expect(page.locator('.page-head .sub')).toContainText('Replaying your misses');
    await solve(page, q);
    await expect(page.getByTestId('la-result')).toBeVisible();
    await page.keyboard.press('Enter');
  }
  await expect(page.getByTestId('end-score')).toHaveText('2');   // it ended by itself: the queue is empty
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN').at(-1);
  expect(r.settings).toMatchObject({ lesson: 'linalg-learn', replay: true }); expect(r.questions.map((x) => x.seed)).toEqual(seeds);
  await page.getByRole('button', { name: /Back to the drills/ }).click();
  await expect(page.getByTestId('la-replay')).toBeDisabled();
  await expect(page.getByTestId('la-replay')).toContainText('(0)');
});

test('Drill my 5 weakest: Learn on those 5 drills only, and the toggles are left alone', async ({ page }) => {
  await twoMisses(page);
  const toggles = await page.locator('[data-la-drill][aria-pressed="true"]').count();
  const expected = LA.weakest((await rounds(page)), 5);
  expect(expected).not.toContain('eig2');   // the drill you just played is not among the unseen ones
  await page.getByTestId('la-weak').click();
  for (let i = 0; i < 6; i++) {
    const q = await current(page);
    expect(expected).toContain(q.drill);
    await solve(page, q);
    await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Escape');
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN').at(-1);
  expect(r.settings.drills.slice().sort()).toEqual(expected.slice().sort()); expect(r.settings.focus).toBe(true);
  await page.getByRole('button', { name: /Back to the drills/ }).click();
  expect(await page.locator('[data-la-drill][aria-pressed="true"]').count()).toBe(toggles);   // the saved choice of drills did not change
});
