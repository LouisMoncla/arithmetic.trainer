// Matrix reflexes: the printable method sheet (M) and the exam chains (C): one matrix carried through the sheet's sequence.
const { test, expect } = require('@playwright/test');
const { openApp, rounds } = require('./helpers');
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

test('M opens the method sheet: the 11 sections, each with its trick and a worked example; it prints; Esc goes back', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await page.keyboard.press('m');
  await expect(page).toHaveURL(/#learn\/linalg\/method$/);
  const cards = page.getByTestId('la-sheet-card');
  await expect(cards).toHaveCount(14);
  await expect(cards.first()).toContainText('Column j');
  await expect(cards.first()).toContainText('Example');
  await expect(cards.nth(4)).toContainText('X² − tr·X + det');
  await expect(cards.nth(10)).toContainText('Bézout');
  for (let i = 0; i < 14; i++) await expect(cards.nth(i).locator('ol li').first()).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header.top')).toBeHidden();
  await expect(page.getByTestId('la-sheet-print')).toBeHidden();
  await expect(cards.first()).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('la-method')).toBeVisible();   // back on the drills
  await page.getByTestId('la-method').click();
  await expect(page.getByTestId('la-sheet')).toBeVisible();
});

test('an exam chain: the same matrix from step 1 to the last, what you found so far on screen, H works, a new matrix follows, saved as its own mode', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await openApp(page, 'learn/linalg');
  await page.keyboard.press('c');
  await expect(page.getByTestId('la-timer')).toHaveCount(0);   // no clock
  const first = await current(page);
  const total = first.chain.of;
  expect(first.chain.step).toBe(0); expect([8, 6, 5].includes(total)).toBe(true);
  await expect(page.getByTestId('la-known')).toHaveCount(0);   // nothing found yet at step 1
  const seed = first.seed; let prevKnown = '';
  for (let k = 0; k < total; k++) {
    const q = await current(page);
    expect(q.seed).toBe(seed); expect(q.chain.step).toBe(k);
    await expect(page.getByTestId('la-question')).toContainText('Exam chain, step ' + (k + 1) + ' of ' + total);
    if (k > 0) { const known = await page.getByTestId('la-known').innerText(); expect(known.length).toBeGreaterThanOrEqual(prevKnown.length); prevKnown = known; await expect(page.getByTestId('la-known')).toContainText('So far on this matrix'); }
    if (k === 1) { await page.keyboard.press('h'); await expect(page.getByTestId('la-method-1')).toContainText('best here'); }
    await solve(page, q);
    await expect(page.getByTestId('la-result')).toBeVisible();
    await expect(page.getByTestId('la-result')).toContainText('Right.');
    await page.keyboard.press('Enter');
  }
  const next = await current(page);   // the chain is done: a new matrix, step 1 again
  expect(next.chain.step).toBe(0); expect(next.seed).not.toBe(seed);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('end-score')).toHaveText(String(total - 1));   // the one helped step does not count as clean
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.settings.lesson).toBe('linalg-chain'); expect(r.settings.duration).toBeUndefined();
  expect(r.questions).toHaveLength(total);
  r.questions.forEach((x, k) => expect(x).toMatchObject({ op: 'la', drill: 'chain', seed, step: k, correct: true }));
  expect(r.questions[1].hinted).toBe(true);
  for (const x of r.questions) expect(LA.make('chain', x.seed, x.step).answerText).toBe(x.answer);
  await page.getByRole('button', { name: /Back to the drills/ }).click();
  await expect(page.getByTestId('la-table').locator('tr[data-drill="chain"]')).toContainText('Exam chains');
  await page.goto(page.url().replace(/#.*$/, '#stats/mode/LEARN-linalg-chain'));
  await expect(page.getByTestId('stats-modes').getByRole('button', { name: 'Learn: Matrix reflexes, exam chains', pressed: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a missed step of a chain shows its methods and the end screen lists it with the matrix', async ({ page }) => {
  await openApp(page, 'learn/linalg');
  await page.keyboard.press('c');
  const q = await current(page);   // step 1: tr and det
  await page.getByTestId('la-answer').fill('9999 9999');
  await page.getByTestId('la-answer').press('Enter');
  await expect(page.getByTestId('la-methods-after')).toHaveJSProperty('open', true);
  await expect(page.getByTestId('la-reason')).toHaveText(q.reason);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('la-review')).toContainText('Methods, best first');
  await expect(page.getByTestId('la-review').locator('.la-m').first()).toBeVisible();
});

for (const [w, h] of [[390, 844], [1100, 700]]) {
  test(`the chain and the sheet fit at ${w} px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await openApp(page, 'learn/linalg');
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    await page.keyboard.press('c');
    for (let k = 0; k < 6; k++) { const q = await current(page); expect(await fits()).toBe(true); await solve(page, q); await page.keyboard.press('Enter'); }
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Back to the drills/ }).click();
    await page.getByTestId('la-method').click();
    await expect(page.getByTestId('la-sheet')).toBeVisible();
    expect(await fits()).toBe(true);
  });
}
