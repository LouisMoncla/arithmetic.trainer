// Learn decks beyond Probability, on the two sample decks (tests/decks-fixture.js, passed as window.AT_DECK_FIXTURES, so
// these tests do not depend on the decks the coach ships): the menu, Learn by keyboard, an exact typed answer, graph
// choices, the graph after an answer, the Graph sheet, hidden empty decks, and every card and reference graph drawn in
// both themes at phone and desktop width.
const { test, expect } = require('@playwright/test');
const { openApp, rounds, jump } = require('./helpers');
const DEFS = require('../decks-fixture.js');
const PFX = require('../proba-fixture.js');

async function open(page, hash, opts, defs) {
  await page.addInitScript((d) => { window.AT_DECK_FIXTURES = d; }, defs || DEFS);
  await page.addInitScript((fx) => { window.AT_PROBA_FIXTURE = fx; }, PFX);
  await openApp(page, hash, opts);
}
const cur = (page) => page.evaluate(() => {
  const q = document.querySelector('[data-testid="proba-question"]'), id = q.dataset.id;
  const deck = window.AT.Decks.list().find((d) => window.AT.Decks.api(d).bank().byId[id]), c = window.AT.Decks.api(deck).bank().byId[id];
  return { id: c.id, game: c.game, answer: c.answer };
});
// the position of the right choice on screen: text choices by their HTML, graph choices by their svg
const rightIndex = (page) => page.evaluate(() => {
  const q = document.querySelector('[data-testid="proba-question"]'), id = q.dataset.id;
  const deck = window.AT.Decks.list().find((d) => window.AT.Decks.api(d).bank().byId[id]), c = window.AT.Decks.api(deck).bank().byId[id];
  if (typeof c.answer === 'string') { const html = window.AT.TeX.rich(c.answer); return Array.from(q.querySelectorAll('.opt .ot')).findIndex((e) => e.innerHTML.includes(html)); }
  // a graph choice: the browser rewrites the svg markup, so compare the geometry of its first curve
  const t = document.createElement('template'); t.innerHTML = window.AT.Plot.svg(c.answer.plot, { size: 'choice' });
  const want = t.content.querySelector('.pl-curve').getAttribute('d');
  return Array.from(q.querySelectorAll('.opt .ot')).findIndex((e) => { const p = e.querySelector('.pl-curve'); return !!p && p.getAttribute('d') === want; });
});
const cell = (page, l, g) => page.getByTestId('proba-cell-' + l + '-' + g);

test('a deck hub: its own chapters and prefix, no scope switch, the progress table, and the settings are remembered', async ({ page }) => {
  await open(page, 'learn/series');
  await expect(page.getByTestId('proba-title')).toHaveText('Series & limits');
  await expect(page.locator('[data-pb-scope]')).toHaveCount(0);                    // the deck has no scopes
  await expect(page.getByTestId('proba-complements')).toHaveCount(0);              // and no complement cards
  await expect(page.locator('tr[data-lecture]')).toHaveCount(3);
  await expect(page.locator('tr[data-lecture="1"] th')).toContainText('S1');
  await expect(page.locator('tr[data-lecture="1"] th')).toContainText('Usual limits');
  await expect(page.locator('[data-pb-lec]')).toHaveText(['S1', 'S2', 'S3']);
  await expect(page.getByTestId('proba-total')).toHaveText('0 / 5');
  await expect(page.getByTestId('proba-total-S1')).toHaveText('0 / 3');
  await expect(page.getByTestId('deck-graphs')).toBeVisible();                     // it has a reference graph
  await page.locator('[data-pb-game="formulas"]').click();
  await page.locator('[data-pb-lec="3"]').click();
  await page.reload();
  await expect(page.locator('[data-pb-game="formulas"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-pb-lec="3"]')).toHaveAttribute('aria-pressed', 'false');
  const st = await page.evaluate(() => window.AT.data.settings);
  expect(st.decks.series).toMatchObject({ scope: 3, game: 'formulas', lectures: [1, 2] });
  expect(st.proba).toBeNull();                                                      // Probability's settings are its own
});

test('Learn by keyboard in a sample deck: an exact typed answer (e^6), the exact form in the feedback, saved under the deck @smoke', async ({ page }) => {
  await open(page, 'learn/series');
  await cell(page, 1, 'compute').click();
  await expect(page.getByTestId('proba-question')).toHaveAttribute('data-id', 'S1-one-plus-2-over-n-3n');
  await expect(page.getByTestId('proba-input')).toBeFocused();
  await page.getByTestId('proba-input').fill('x');                                 // the variable is not an answer
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-err')).toContainText('read that number');
  await expect(page.getByTestId('proba-err')).toContainText('exact value like pi/3');   // this deck takes exact answers
  await expect(page.getByTestId('proba-result')).toHaveCount(0);
  await page.getByTestId('proba-input').fill('e^5');                               // a clean miss
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-result')).toContainText('Not quite');
  await expect(page.getByTestId('proba-result')).toContainText('about 403.429');
  await expect(page.getByTestId('proba-result').locator('math').first()).toBeVisible();   // e^6 drawn as maths
  await page.keyboard.press('Enter');                                              // a pool of one: the card again
  await page.getByTestId('proba-input').fill('e^6');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-result')).toContainText('Right');
  await page.keyboard.press('Enter');
  await page.getByTestId('proba-input').fill('403,43');                            // the decimal works too
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('proba-result')).toContainText('Right');
  await page.keyboard.press('Escape');
  const saved = (await rounds(page)).filter((r) => r.mode === 'LEARN');
  expect(saved).toHaveLength(1);
  expect(saved[0].settings.lesson).toBe('deck-series-learn');
  expect(saved[0].questions.map((q) => [q.correct, q.given])).toEqual([[false, 'e^5'], [true, 'e^6'], [true, '403,43']]);
  expect(saved[0].questions[0]).toMatchObject({ op: 'pb', id: 'S1-one-plus-2-over-n-3n', chapter: 1, game: 'compute' });
  expect(saved[0].questions[0].answer).toBe('e^6 ≈ 403.4288');
  expect(await page.evaluate(() => 'lecture' in window.AT.data.rounds[0].questions[0])).toBe(false);   // only Probability uses the lecture field
});

test('graph choices: a 2-column grid, keys 1–4 choose, the right graph is inverted and the wrong pick is marked', async ({ page }) => {
  await open(page, 'learn/trig');
  await cell(page, 2, 'laws').click();
  await expect(page.getByTestId('proba-question')).toHaveAttribute('data-id', 'T2-which-arctan');
  await expect(page.locator('.pb-graphs .opt')).toHaveCount(4);
  await expect(page.locator('.pb-graphs .opt svg.plot-choice')).toHaveCount(4);
  const cols = await page.locator('.pb-graphs').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(2);
  await expect(page.locator('.pb-graphs .opt[data-opt="0"] kbd')).toHaveText('1');
  const right = await rightIndex(page);
  expect(right).toBeGreaterThanOrEqual(0);
  const wrong = right === 1 ? 2 : 1;                                               // key 2 when it is a miss, else 3
  await page.keyboard.press(String(wrong + 1));
  await expect(page.getByTestId('proba-result')).toContainText('Not quite');
  await expect(page.locator('.pb-graphs .opt.right')).toHaveCount(1);
  await expect(page.locator('.pb-graphs .opt.chosen')).toHaveCount(1);
  await expect(page.locator('.pb-graphs .opt').nth(right)).toHaveClass(/right/);
  await expect(page.locator('.pb-graphs .opt').nth(wrong)).toHaveClass(/chosen/);
  await expect(page.getByTestId('proba-explain')).toContainText('odd, increasing');
  // the inverted graph is still drawn: its curve takes the row's text colour (the page background)
  const same = await page.evaluate(() => {
    const b = document.querySelector('.pb-graphs .opt.right'), c = b.querySelector('.pl-curve');
    return getComputedStyle(c).stroke === getComputedStyle(b).color;
  });
  expect(same).toBe(true);
  await page.keyboard.press('Escape');
  const q = (await rounds(page)).filter((r) => r.mode === 'LEARN')[0].questions[0];
  expect(q).toMatchObject({ id: 'T2-which-arctan', correct: false, chapter: 2 });
  expect(q.given).toMatch(/^graph of y = /);
  expect(q.answer).toBe('graph of y = atan(x)');
});

// ---------- every card and every reference graph, drawn ----------

