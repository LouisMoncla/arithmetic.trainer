// Learn › Probability, on the 25 sample cards (tests/proba-fixture.js, passed as window.AT_PROBA_FIXTURE, so these tests
// do not depend on the real bank): the hub and its filters, Learn (feedback, the comeback, true/false, typed numbers),
// hints, Sprint, complements, the progress table, the cheat-sheet copy, reload, and every card drawn in both themes.
const { test, expect } = require('@playwright/test');
const { openApp, rounds, jump, endRound } = require('./helpers');
const FX = require('../proba-fixture.js');
const BY = Object.fromEntries(FX.map((c) => [c.id, c]));

// Open the app on a route with the fixture bank in place.
async function open(page, hash, opts, bank) {
  await page.addInitScript((fx) => { window.AT_PROBA_FIXTURE = fx; }, bank || FX);
  await openApp(page, hash, opts);
}
const hub = (page, opts) => open(page, 'learn/proba', opts);
const cur = (page) => page.evaluate(() => {
  const q = document.querySelector('[data-testid="proba-question"]'), c = window.AT.Proba.bank().byId[q.dataset.id];
  return { id: c.id, game: c.game, answer: c.answer };
});
// The position of the right choice on screen (same renderer, so the HTML matches exactly).
const rightIndex = (page) => page.evaluate(() => {
  const q = document.querySelector('[data-testid="proba-question"]'), c = window.AT.Proba.bank().byId[q.dataset.id], html = window.AT.TeX.rich(c.answer);
  return Array.from(q.querySelectorAll('.opt .ot')).findIndex((e) => e.innerHTML === html);
});
// Answer the current card right or wrong, by keyboard. Returns the card.
async function play(page, ok) {
  const c = await cur(page);
  if (c.game === 'truefalse') await page.keyboard.press((ok ? c.answer : !c.answer) ? 't' : 'f');
  else if (c.game === 'compute') { await page.getByTestId('proba-input').fill(ok ? String(c.answer) : '987654'); await page.keyboard.press('Enter'); }
  else { const r = await rightIndex(page); await page.keyboard.press(String((ok ? r : r === 0 ? 1 : 0) + 1)); }
  return c;
}
const game = (page, id) => page.locator('[data-pb-game="' + id + '"]').click();
const cell = (page, l, g) => page.getByTestId('proba-cell-' + l + '-' + g);
const subNum = async (page) => +/Card (\d+)/.exec(await page.locator('.page-head .sub').textContent())[1];

test('Learn: a wrong answer shows the explanation, and the card comes back 3 to 5 cards later, marked Again; T/F and 1/2 work @smoke', async ({ page }) => {
  await hub(page);
  await game(page, 'truefalse');
  await page.keyboard.press('l');
  await expect(page.getByTestId('proba-question')).toBeVisible();
  expect(await subNum(page)).toBe(1);
  const first = await play(page, false);
  expect(first.id).toBe('L1-double-series-swap');   // new cards come in file order
  await expect(page.getByTestId('proba-result')).toBeVisible();
  await expect(page.getByTestId('proba-result')).toContainText('Not quite');
  await expect(page.getByTestId('proba-explain')).toContainText('Slide counterexample');
  await expect(page.getByTestId('proba-source')).toContainText('L1 slides');
  await expect(page.locator('.opt.right')).toHaveCount(1);
  await expect(page.locator('.opt.chosen')).toHaveCount(1);   // the wrong pick is struck through
  await page.keyboard.press('Enter');
  let back = null;
  for (let i = 0; i < 8 && back === null; i++) {
    const n = await subNum(page);
    if (await page.getByTestId('proba-again').count()) { back = n; expect((await cur(page)).id).toBe(first.id); break; }
    // 1 and 2 are True and False too
    const c = await cur(page);
    await page.keyboard.press(c.answer ? '1' : '2');
    await expect(page.getByTestId('proba-result')).toContainText('Right');
    await page.keyboard.press('Enter');
  }
  expect(back).toBeGreaterThanOrEqual(4);   // the first card was number 1: 3 to 5 cards later is number 4 to 6
  expect(back).toBeLessThanOrEqual(6);
  await page.keyboard.press('Escape');
  const saved = (await rounds(page)).filter((r) => r.mode === 'LEARN');
  expect(saved).toHaveLength(1);
  expect(saved[0].settings.lesson).toBe('proba-learn');
  expect(saved[0].questions[0]).toMatchObject({ op: 'pb', id: first.id, correct: false, hinted: false });
  expect(saved[0].questions.filter((q) => q.again)).toHaveLength(0);   // the comeback was not answered (Esc on it)
});

test('Quick compute: 3/8 and 0,375 are accepted; text that is not a number shows a message and is not an attempt', async ({ page }) => {
  await hub(page);
  await game(page, 'compute');
  await page.keyboard.press('l');
  await expect(page.getByTestId('proba-input')).toBeFocused();
  expect((await cur(page)).id).toBe('L2-taxi');
  await page.getByTestId('proba-input').fill('abc');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-err')).toContainText('read that number');
  await expect(page.getByTestId('proba-result')).toHaveCount(0);   // still the same card, still waiting
  await page.getByTestId('proba-input').fill('3/0');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-err')).toContainText('read that number');
  await page.getByTestId('proba-input').fill('5/12');   // 0.4167: within the card's tolerance 0.002 of 0.4138? no: 0.0029 off
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-result')).toContainText('Not quite');
  await expect(page.getByTestId('proba-result')).toContainText('0.4138');
  await page.keyboard.press('Enter');   // next card: the next new one in file order (poi, then bin-pmf)
  expect((await cur(page)).id).toBe('L4-poi-ex2');
  await page.getByTestId('proba-input').fill('6e0');   // scientific notation
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-result')).toContainText('Right');
  await page.keyboard.press('Enter');
  expect((await cur(page)).id).toBe('L3-bin-pmf');
  await page.getByTestId('proba-input').fill('3 / 8');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-result')).toContainText('Right');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-again')).toBeVisible();   // the taxi miss, 3 cards later
  expect((await cur(page)).id).toBe('L2-taxi');
  await page.keyboard.press('Escape');
  const qs = (await rounds(page)).filter((r) => r.mode === 'LEARN')[0].questions;
  expect(qs).toHaveLength(3);   // the unreadable entries are not in there
  expect(qs.map((q) => q.correct)).toEqual([false, true, true]);
  expect(qs[2]).toMatchObject({ id: 'L3-bin-pmf', given: '3 / 8' });
});

test('H: half of the wrong choices go on a card without a hint, the card\'s own hint is shown on one that has it; either is saved as hinted', async ({ page }) => {
  await hub(page);
  await cell(page, 3, 'laws').click();   // L3-geo-var: 5 choices, no hint
  await expect(page.getByTestId('proba-question')).toHaveAttribute('data-id', 'L3-geo-var');
  await expect(page.locator('.fq-opts .opt')).toHaveCount(5);
  await page.keyboard.press('h');
  await expect(page.locator('.fq-opts .opt')).toHaveCount(3);   // 4 wrong choices: 2 removed
  await expect(page.getByTestId('proba-hint')).toContainText('Half of the wrong choices are gone');
  expect(await rightIndex(page)).toBeGreaterThanOrEqual(0);   // the right one stays
  await page.keyboard.press('h');   // once per card
  await expect(page.locator('.fq-opts .opt')).toHaveCount(3);
  await play(page, true);
  await expect(page.getByTestId('proba-result')).toContainText('Right');
  await page.keyboard.press('Escape');
  expect((await rounds(page)).filter((r) => r.mode === 'LEARN')[0].questions[0]).toMatchObject({ id: 'L3-geo-var', correct: true, hinted: true });
  await jump(page, 500);
  await page.keyboard.press('Enter');   // back to the hub
  await cell(page, 3, 'proof').click();   // L3-tail-formula-proof has its own hint
  await expect(page.getByTestId('proba-question')).toHaveAttribute('data-id', 'L3-tail-formula-proof');
  await expect(page.locator('.fq-opts .opt')).toHaveCount(4);
  await expect(page.getByTestId('proba-hint')).toHaveCount(0);
  await page.keyboard.press('h');
  await expect(page.getByTestId('proba-hint')).toContainText('Hint.');
  await expect(page.getByTestId('proba-hint').locator('math').first()).toBeVisible();
  await expect(page.locator('.fq-opts .opt')).toHaveCount(4);   // nothing removed: the hint text is the help
  // true/false cards have no hint
  await page.keyboard.press('Escape');   // nothing answered on this card: straight back to the hub, nothing saved
  await cell(page, 1, 'truefalse').click();
  await page.keyboard.press('h');
  await expect(page.getByTestId('proba-hint')).toHaveCount(0);
});

test('Sprint 60: a clock, +1 for right, −1 for wrong, Tab skips, no feedback, then every miss with its explanation; saved as its own mode @smoke', async ({ page }) => {
  await hub(page);
  await game(page, 'truefalse');
  await page.keyboard.press('s');
  await expect(page.getByTestId('proba-timer')).toHaveText('60');
  await expect(page.getByTestId('proba-score')).toHaveText('0');
  const missed = await play(page, false);
  await expect(page.getByTestId('proba-result')).toHaveCount(0);   // no feedback in a sprint
  await expect(page.getByTestId('proba-score')).toHaveText('−1');
  await play(page, true);
  await play(page, true);
  await expect(page.getByTestId('proba-score')).toHaveText('1');
  await page.keyboard.press('Tab');   // a skip costs nothing
  await expect(page.getByTestId('proba-score')).toHaveText('1');
  await jump(page, 20000);
  await expect(page.getByTestId('proba-timer')).toHaveText(/^4\d$/);
  await endRound(page, 41000);
  await expect(page.getByTestId('end-score')).toHaveText('1');
  await expect(page.locator('.end-head .sub')).toContainText('2 of 4 right, 50%');
  const review = page.getByTestId('proba-review');
  await expect(review.locator('li')).toHaveCount(2);   // the wrong one and the skipped one
  await expect(review.locator('li[data-id="' + missed.id + '"]')).toContainText('Wrong');
  await expect(review.locator('li[data-id="' + missed.id + '"]')).toContainText(BY[missed.id].explain.split('$')[0].slice(0, 20));
  await expect(review).toContainText('Skipped');
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.settings).toMatchObject({ lesson: 'proba-sprint-60', duration: 60, penalty: 1 });
  expect(r.score).toBe(1);
  expect(r.questions[3]).toMatchObject({ skipped: true, correct: false });
});

test('the end screen lists missed and hinted cards; Enter goes back to the hub, L learns again', async ({ page }) => {
  await hub(page);
  await game(page, 'truefalse');
  await page.keyboard.press('l');
  const a = await play(page, false);   // missed
  await page.keyboard.press('Enter');
  await page.keyboard.press('h');   // no hint on true/false: nothing happens
  const b = await play(page, true);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('end-score')).toHaveText('1');
  await expect(page.locator('.end-head .sub')).toContainText('1 of 2 right, 50%');
  const items = page.getByTestId('proba-review').locator('li');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toHaveAttribute('data-id', a.id);
  await expect(items.first()).toContainText('Why.');
  await expect(items.first()).toContainText('L1 slides');
  expect(b.id).not.toBe(a.id);
  await jump(page, 500);
  await page.keyboard.press('l');
  await expect(page.getByTestId('proba-question')).toBeVisible();
  await page.keyboard.press('Escape');   // nothing answered: back to the hub, nothing saved
  await expect(page.getByTestId('proba-title')).toBeVisible();
  expect((await rounds(page)).filter((r) => r.mode === 'LEARN')).toHaveLength(1);
});

test('settings and progress survive a reload; mastery needs 2 right answers in the last 3 days', async ({ page }) => {
  await hub(page);
  await page.locator('[data-pb-scope="6"]').click();
  await page.getByTestId('proba-complements').click();
  await game(page, 'truefalse');
  await page.locator('[data-pb-lec="6"]').click();
  await expect(cell(page, 1, 'truefalse')).toContainText('0 / 2');
  await cell(page, 1, 'truefalse').click();
  for (let i = 0; i < 3; i++) { await play(page, true); await page.keyboard.press('Enter'); }
  await play(page, true);
  await expect(page.getByTestId('proba-result')).toContainText('Right');
  await page.keyboard.press('Escape');
  await jump(page, 500);
  await page.keyboard.press('Enter');
  await expect(cell(page, 1, 'truefalse')).toContainText('2 / 2');   // 2 cards, 2 right answers each, no hint, fast
  await page.reload();
  await expect(cell(page, 1, 'truefalse')).toContainText('2 / 2');
  await expect(page.locator('[data-pb-scope="6"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('proba-complements')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-pb-game="truefalse"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-pb-lec="6"]')).toHaveAttribute('aria-pressed', 'false');
  expect((await page.evaluate(() => window.AT.data.settings.proba))).toMatchObject({ scope: 6, complements: true, game: 'truefalse' });
  // the Learn tab counts the same cards
  await page.goto(page.url().replace(/#.*$/, '#learn'));
  await expect(page.getByTestId('learn-lesson-proba')).toContainText('2 of 25 mastered');   // scope 1–6 with complements
});
