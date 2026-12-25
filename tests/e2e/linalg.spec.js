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

test('Learn lists Matrix reflexes; the page has the 14 sections of the sheet, each with its trick, and 33 drill toggles', async ({ page }) => {
  await openApp(page, 'learn');
  await expect(page.getByTestId('learn-lesson-linalg')).toContainText('Not started');
  await page.getByTestId('learn-lesson-linalg').click();
  await expect(page).toHaveURL(/#learn\/linalg$/);
  await expect(page.getByTestId('learn-title')).toHaveText('Matrix reflexes');
  for (let n = 1; n <= 14; n++) { await expect(page.getByTestId('la-section-' + n)).toBeVisible(); await expect(page.getByTestId('la-trick-' + n)).toContainText('The trick'); }
  await expect(page.getByTestId('la-trick-1')).toContainText('Column j');
  await expect(page.getByTestId('la-trick-11')).toContainText('Bézout');
  await expect(page.locator('[data-la-drill]')).toHaveCount(33);
  await expect(page.locator('[data-la-drill][aria-pressed="true"]')).toHaveCount(33);   // all on = mixed
  await expect(page.getByTestId('la-table').locator('tr')).toHaveCount(34);
  await page.getByTestId('la-drill-rank').click();
  await expect(page.locator('[data-la-drill][aria-pressed="true"]')).toHaveCount(32);
  await page.getByTestId('la-all').click();
  await expect(page.locator('[data-la-drill][aria-pressed="true"]')).toHaveCount(33);
  await expect(page.getByTestId('la-learn')).toContainText('no clock');
});

test('Learn has no clock: nothing counts down, ten minutes pass and it is still there; a miss shows every method, best first', async ({ page }) => {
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

test('H shows the methods for this question before you answer, numbered, best first; the question then counts as helped', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await page.keyboard.press('Enter');
  const q = await current(page);
  await expect(page.getByTestId('la-methwrap')).toBeHidden();
  await page.keyboard.press('h');   // the answer box has the focus: H must still work there
  await expect(page.getByTestId('la-methwrap')).toBeVisible();
  await expect(page.getByTestId('la-trickline')).toContainText(q.trick);
  await expect(page.getByTestId('la-methods').locator('li')).toHaveCount(q.methods.length);
  await expect(page.getByTestId('la-method-1')).toContainText('best here');
  await expect(page.getByTestId('la-method-1')).toContainText(q.methods[0].name);
  await expect(page.getByTestId('la-method-1')).toContainText(q.methods[0].how);
  if (q.methods.length > 1) await expect(page.getByTestId('la-method-2')).not.toContainText('best here');
  await solve(page, q);   // right, but with the methods
  await expect(page.getByTestId('la-result')).toContainText('Right.');
  await expect(page.getByTestId('la-methods-after')).toHaveJSProperty('open', false);   // right: collapsed
  await page.keyboard.press('Enter');
  const second = await current(page);
  await solve(page, second);   // right, no help
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('end-score')).toHaveText('1');   // only the clean one counts
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.questions[0]).toMatchObject({ correct: true, hinted: true }); expect(r.questions[1].hinted).toBeUndefined(); expect(r.score).toBe(1);
  await page.getByRole('button', { name: /Back to the drills/ }).click();
  await expect(page.getByTestId('stat-la-acc')).toBeVisible();
  await expect(page.getByTestId('la-table').locator('tr[data-drill="' + q.drill + '"] td').nth(1)).toContainText(/\d/);
});

test('a mixed sprint: every kind of drill answered right is taken at once, the score counts, the round is saved with its drills', async ({ page }) => {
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

test('yes or no, four choices, λ or n, fractions and vectors: the keys work and a wrong one is explained', async ({ page }) => {
  for (const drill of ['diag', 'minpoly', 'evec', 'kerbasis', 'invpoly', 'diagpd']) {
    await openApp(page, 'learn/linalg');
    await only(page, drill);
    await sprint(page);
    const q = await current(page);
    if (q.kind === 'yn') await expect(page.getByTestId('la-yes')).toBeVisible();
    if (q.kind === 'choice') { await expect(page.locator('[data-opt]')).toHaveCount(4); await expect(page.locator('.la-opts math').first()).toBeVisible(); }
    await solveWrong(page, q);
    await expect(page.getByTestId('la-result')).toBeVisible();
    await expect(page.getByTestId('la-right')).toHaveText(q.answerText);
    await expect(page.getByTestId('la-reason')).toHaveText(q.reason);
    await page.goto('about:blank');
  }
});

test('a question reopens from its code with its answer, reason and methods', async ({ page }) => {
  const q = LA.make('rank', 4242);
  await openApp(page, 'learn/linalg/q/rank/4242');
  await expect(page.getByTestId('la-question')).toContainText('Rank');
  await expect(page.getByTestId('la-right')).toHaveText(q.answerText);
  await expect(page.getByTestId('la-reason')).toHaveText(q.reason);
  await expect(page.getByTestId('la-methods').locator('li')).toHaveCount(q.methods.length);
  await expect(page.locator('.la-m .la-c')).toHaveCount(q.mats[0].rows.length * q.mats[0].rows[0].length);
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
  for (const [w, h] of [[390, 844], [1100, 700]]) {
    test(`matrices, tricks and methods fit at ${w} px in ${scheme} mode: the page, Learn with H open, a sprint and the end screen`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.emulateMedia({ colorScheme: scheme });
      await openApp(page, 'learn/linalg');
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      expect(await fits()).toBe(true);
      await page.getByTestId('la-learn').click();
      for (let i = 0; i < 6; i++) {
        const q = await current(page);
        await page.keyboard.press('h');
        await expect(page.getByTestId('la-methwrap')).toBeVisible();
        expect(await fits()).toBe(true);
        await solve(page, q);
        await expect(page.getByTestId('la-result')).toBeVisible();
        expect(await fits()).toBe(true);
        await page.keyboard.press('Enter');
      }
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('end-score')).toBeVisible();
      expect(await fits()).toBe(true);
      await page.getByRole('button', { name: /Back to the drills/ }).click();
      await sprint(page);
      for (let i = 0; i < 8; i++) {
        const q = await current(page);
        expect(await fits()).toBe(true);
        if (i % 2) { await page.keyboard.press('Tab'); } else await solve(page, q);
        await expect(page.getByTestId('la-question')).toBeVisible();
      }
      await endRound(page, 61000);
      await expect(page.getByTestId('la-review')).toBeVisible();
      expect(await fits()).toBe(true);
    });
  }
}
