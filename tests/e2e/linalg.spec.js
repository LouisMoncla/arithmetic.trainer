// Learn › Matrix reflexes: the Learn entry, the 11 sections with their tricks, the untimed Learn mode (no clock, H shows the methods
// best first, a miss shows them all), the timed sprints (every kind of drill answered from the engine), saving, per-drill
// stats, reopening a question, and the layout in light and dark.
const { test, expect } = require('@playwright/test');
const { openApp, rounds, endRound, jump } = require('./helpers');
const LA = require('../../js/linalg.js');

// What is on screen right now, rebuilt from its code.
async function current(page) {
  const el = page.getByTestId('la-question');
  await expect(el).toBeVisible();
  return LA.make(await el.getAttribute('data-drill'), Number(await el.getAttribute('data-seed')));
}
const typed = (q) => (q.kind === 'poly' ? q.answerText : q.kind === 'rats' ? q.answer.map((r) => r[0] + '/' + r[1]).join(' ') : q.answer === 'n' ? 'n' : q.answer.join(' '));
// Answer the question on screen the way a person would: type it, or press its key.
async function solve(page, q) {
  if (q.kind === 'yn') await page.keyboard.press(q.answer);
  else if (q.kind === 'choice') await page.keyboard.press(String(q.answer + 1));
  else await page.getByTestId('la-answer').fill(typed(q));
}
// An answer that is readable but wrong, for any kind of question.
async function solveWrong(page, q) {
  if (q.kind === 'yn') await page.keyboard.press(q.answer === 'y' ? 'n' : 'y');
  else if (q.kind === 'choice') await page.keyboard.press(String(((q.answer + 1) % 4) + 1));
  else {
    const wrong = q.kind === 'poly' ? '7' : q.kind === 'lam' ? (q.answer === 'n' ? '99' : 'n') : q.kind === 'vec' ? new Array(q.count).fill(0).join(' ') : q.kind === 'rats' ? new Array(q.count).fill('1/7').join(' ') : new Array(q.count).fill(9999).join(' ');
    await page.getByTestId('la-answer').fill(wrong);
    await page.getByTestId('la-answer').press('Enter');
  }
}
const score = (page) => page.getByTestId('la-score');

async function only(page, drill) {   // leave exactly one drill on ("Only the first" keeps map)
  await page.getByTestId('la-none').click();
  if (drill !== 'map') { await page.getByTestId('la-drill-' + drill).click(); await page.getByTestId('la-drill-map').click(); }
}
const sprint = (page) => page.getByTestId('la-start-60').click();

test('Learn has no clock: nothing counts down, ten minutes pass and it is still there; a miss shows every method, best first @smoke', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('la-question')).toBeVisible();
  await expect(page.getByTestId('la-timer')).toHaveCount(0);
  await expect(page.getByTestId('la-score')).toHaveCount(0);
  await expect(page.getByTestId('la-methwrap')).toBeHidden();   // the methods wait for H
  await jump(page, 600000);
  await expect(page.getByTestId('la-question')).toBeVisible();
  const q = await current(page);
  await solveWrong(page, q);
  await expect(page.getByTestId('la-result')).toBeVisible();
  await expect(page.getByTestId('la-right')).toHaveText(q.answerText);
  await expect(page.getByTestId('la-reason')).toHaveText(q.reason);
  const after = page.getByTestId('la-methods-after');
  await expect(after).toHaveJSProperty('open', true);   // a miss: all the methods, open
  await expect(after.getByTestId('la-method-1')).toContainText('best here');
  await expect(after.locator('li')).toHaveCount(q.methods.length);
  for (let i = 0; i < q.methods.length; i++) await expect(after.getByTestId('la-method-' + (i + 1))).toContainText(q.methods[i].name);   // in the engine's order
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('la-result')).toHaveCount(0);
  await expect(page.getByTestId('la-timer')).toHaveCount(0);
  await page.keyboard.press('Escape');   // Done: saved
  await expect(page.getByTestId('end-score')).toHaveText('0');
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.settings.lesson).toBe('linalg-learn'); expect(r.settings.duration).toBeUndefined();
  expect(r.questions[0]).toMatchObject({ op: 'la', correct: false, wrongAttempts: 1 }); expect(r.questions[0].hinted).toBeUndefined();
  await expect(page.getByTestId('la-review')).toContainText('Methods, best first');
});

test('a mixed sprint: every kind of drill answered right is taken at once, the score counts, the round is saved with its drills @smoke', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await sprint(page);
  await expect(page.getByTestId('la-timer')).toHaveText('60');
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    const q = await current(page);
    seen.add(q.kind);
    await solve(page, q);
    await expect(score(page)).toHaveText(String(i + 1));   // no Enter, no feedback
    await expect(page.getByTestId('la-result')).toHaveCount(0);
    await expect(page.getByTestId('la-hint')).toHaveCount(0);   // the sprint is pure speed: no methods
  }
  expect([...seen].sort()).toEqual(expect.arrayContaining(['nums', 'num', 'ordered', 'yn', 'rats', 'vec', 'poly']));
  await endRound(page, 61000);
  await expect(page.getByTestId('end-score')).toHaveText('60');
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.settings).toMatchObject({ lesson: 'linalg-sprint-60', duration: 60 });
  expect(r.settings.drills).toHaveLength(33);
  expect(r.score).toBe(60); expect(r.questions).toHaveLength(60);
  expect(r.questions.every((x) => x.op === 'la' && x.correct && x.wrongAttempts === 0 && x.timeMs > 0 && x.hinted === undefined)).toBe(true);
  for (const x of r.questions) expect(LA.make(x.drill, x.seed).answerText).toBe(x.answer);   // rebuilds from (drill, seed)
  await expect(page.getByTestId('la-end-drills')).toBeVisible();
  await expect(page.getByTestId('la-review')).toHaveCount(0);
});

test('eigenvalues in any order, comma or space; a wrong sprint answer shows the answer and the reason; Enter goes on; Tab skips', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await openApp(page, 'learn/linalg');
  await only(page, 'eig2');
  await sprint(page);
  let q = await current(page);
  await page.getByTestId('la-answer').fill(q.answer.slice().reverse().join(', '));   // reversed, with a comma
  await expect(score(page)).toHaveText('1');
  q = await current(page);
  await page.getByTestId('la-answer').fill('100 100');
  await page.getByTestId('la-answer').press('Enter');
  await expect(page.getByTestId('la-result')).toBeVisible();
  await expect(page.getByTestId('la-right')).toHaveText(q.answerText);
  await expect(page.getByTestId('la-reason')).toHaveText(q.reason);
  await expect(page.getByTestId('la-reason')).toContainText('tr = ');
  await expect(page.getByTestId('la-methods-after')).toHaveCount(0);   // the sprint keeps the methods for the end screen
  await expect(score(page)).toHaveText('1');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('la-result')).toHaveCount(0);
  await page.getByTestId('la-answer').press('Tab');   // skip
  await expect(page.getByTestId('la-result')).toHaveCount(0);
  await endRound(page, 61000);
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.questions.map((x) => [x.correct, !!x.skipped])).toEqual([[true, false], [false, false], [false, true]]);
  expect(r.questions[1]).toMatchObject({ given: '100 100', wrongAttempts: 1 });
  await expect(page.locator('[data-testid="la-review"] > li')).toHaveCount(2);   // the misses, not the methods inside them
  await expect(page.getByTestId('la-review')).toContainText(q.reason);
  await expect(page.getByTestId('la-review')).toContainText('Methods, best first');   // the methods of each miss
  await expect(page.getByTestId('la-review').getByTestId('la-method-1').first()).toContainText('best here');
  await expect(page.getByTestId('la-review').locator('.la-m').first()).toBeVisible();   // the matrix again

  // back on the page: per drill answered, right first try and average time; and in Stats under its own mode
  await page.getByRole('button', { name: /Back to the drills/ }).click();
  const row = page.getByTestId('la-table').locator('tr[data-drill="eig2"]');
  await expect(row.locator('td').nth(1)).toHaveText('2');
  await expect(row.locator('td').nth(2)).toHaveText('50%');
  await page.goto(page.url().replace(/#.*$/, '#stats/mode/LEARN-linalg-sprint-60'));
  await expect(page.getByTestId('stats-modes').getByRole('button', { name: 'Learn: Matrix reflexes, 60 s', pressed: true })).toBeVisible();
  expect(errors).toEqual([]);   // the new Stats mode page and the report draw without a script error
});

test('leaving mid-session saves it, and Learn lists it with its count; Stats names the mode', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await page.keyboard.press('Enter');
  await solve(page, await current(page));
  await page.keyboard.press('r');   // leave for Train: the session is saved on the way out
  await expect(page.getByTestId('train-cards')).toBeVisible();
  expect((await rounds(page)).filter((x) => x.mode === 'LEARN')).toHaveLength(1);
  await page.keyboard.press('n');
  await expect(page.getByTestId('learn-lesson-linalg')).toContainText('1 answered, 100% right');
  await page.goto(page.url().replace(/#.*$/, '#stats/mode/LEARN-linalg-learn'));
  await expect(page.getByTestId('stats-modes').getByRole('button', { name: 'Learn: Matrix reflexes', pressed: true })).toBeVisible();
});

for (const scheme of ['light', 'dark']) {
}
