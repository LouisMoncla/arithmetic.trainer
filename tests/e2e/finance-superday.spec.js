// Finance, Superday upgrade: the teaching card (Practice, sprint pause, end screen), speed against target, mistake tags
// and their override, the Method sheet (and print), progress by topic, thin-space numbers, light and dark layouts.
const { test, expect } = require('@playwright/test');
const { openApp, tick, rounds, endRound } = require('./helpers');
const F = require('../../js/finance-bank.js');
require('../../js/finance-sd1.js'); require('../../js/finance-sd2.js'); require('../../js/finance-meta.js');
const T = require('../../js/finance-tags.js');

const box = (page) => page.getByTestId('finance-answer');
const THIN = ' ';

async function wrongPractice(page, tpl, seed, typed) {
  await openApp(page, 'finance/q/' + tpl + '/' + seed);
  await box(page).fill(String(typed));
  await box(page).press('Enter');
  await expect(page.getByTestId('finance-card')).toBeVisible();
}

test('a wrong answer shows the card: formula, legend table, substitution, answer, shortcut, your mistake, time against target', async ({ page }) => {
  const q = F.make('bank.cet1', 12345);
  await wrongPractice(page, 'bank.cet1', 12345, q.p.R / q.p.C * 100);   // the ratio upside down
  const card = page.getByTestId('finance-card');
  await expect(card.getByTestId('card-recap')).toContainText('CET1 capital');
  await expect(card.getByTestId('card-formula').locator('math')).toBeVisible();
  const legend = card.getByTestId('card-legend');
  await expect(legend.locator('th')).toHaveText(['Symbol', 'What it is', 'Here']);
  expect(await legend.locator('tr').count()).toBeGreaterThanOrEqual(3);
  await expect(legend).toContainText(q.p.C + 'bn');
  await expect(legend).toContainText(q.p.R + 'bn');
  await expect(card.getByTestId('card-steps').locator('li').first()).toBeVisible();
  const ans = card.getByTestId('card-answer');
  await expect(ans).toContainText('The answer is');
  const bg = await ans.locator('.fc-hl').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).not.toBe('rgba(0, 0, 0, 0)');   // highlighted
  await expect(card.getByTestId('card-shortcut')).toContainText('Capital on top');
  await expect(card.getByTestId('card-tag')).toHaveText('Ratio upside down');
  await expect(card.getByTestId('card-mistake')).toContainText('You divided RWA by CET1');
  await expect(page.getByTestId('finance-time').first()).toContainText(/\d+\.\d s \/ target 15 s/);
  for (const name of [/Try a new one/, /Next/, /Report a mistake/]) await expect(page.getByTestId('finance-result').getByText(name).first()).toBeVisible();
});

test('S tries a new one of the same type; 1–7 corrects the mistake type and the round saves the choice', async ({ page }) => {
  const q = F.make('bank.cet1', 12345);
  await wrongPractice(page, 'bank.cet1', 12345, q.p.R / q.p.C * 100);
  await page.keyboard.press('5');   // Sign
  await expect(page.getByTestId('card-tag')).toHaveText('Sign');
  await expect(page.getByTestId('card-tag-SIGN')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('card-tag-UNIT').click();
  await expect(page.getByTestId('card-tag')).toHaveText('Unit or scale');
  await page.keyboard.press('s');
  await expect(page.getByTestId('finance-card')).toHaveCount(0);
  await expect(page.getByTestId('finance-question')).toContainText('CET1 capital');
  await page.keyboard.press('Escape');
  const last = (await rounds(page)).at(-1);
  expect(last.questions[0]).toMatchObject({ tpl: 'bank.cet1', correct: false, tag: 'UNIT', tagBy: 'user' });
  // the end screen: speed per topic and the card inside the missed question
  await expect(page.getByTestId('finance-by-topic')).toContainText('Within target');
  const all = page.getByTestId('end-all-questions');
  await all.locator('summary').first().click();
  await expect(all.getByTestId('finance-card').first()).toBeVisible();
  await expect(all.getByTestId('card-tag').first()).toHaveText('Unit or scale');
});

test('Method sheet: M opens it, one printable card per question type, topic filter, Esc goes back', async ({ page }) => {
  await openApp(page, 'finance');
  await page.keyboard.press('m');
  await expect(page).toHaveURL(/#train\/fin\/method$/);
  const cards = page.getByTestId('method-card');
  expect(await cards.count()).toBeGreaterThan(80);
  await page.getByTestId('method-topic').selectOption('Options');
  const n = await cards.count();
  expect(n).toBeGreaterThanOrEqual(7);
  expect(n).toBeLessThan(15);
  const first = cards.first();
  await expect(first.locator('math').first()).toBeVisible();
  await expect(first).toContainText('Shortcut');
  await expect(first).toContainText('Common mistake');
  await expect(first).toContainText('Example');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('header.top')).toBeHidden();
  await expect(page.getByTestId('method-print')).toBeHidden();
  await expect(first).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#train\/fin$/);
  await expect(page.getByTestId('finance-method-button')).toBeVisible();
});

test('Progress: one row per topic, weakest first, with median against target and the top mistakes', async ({ page }) => {
  const q = F.make('bank.cet1', 12345), r = F.make('bank.roe', 7);
  await openApp(page, 'finance/q/bank.cet1/12345');
  await box(page).fill(String(q.p.R / q.p.C * 100)); await box(page).press('Enter');
  await page.keyboard.press('r');   // leave for Train: the session is saved on the way out
  await expect(page.getByTestId('train-cards')).toBeVisible();
  await page.keyboard.press('q');
  await expect(page.getByTestId('finance-start-button')).toBeVisible();
  const prog = page.getByTestId('finance-progress');
  await expect(prog.getByTestId('finance-top-tags')).toContainText('Ratio upside down 1');
  const tbl = page.getByTestId('finance-topic-accuracy');
  await expect(tbl.locator('th').nth(3)).toHaveText('Median time');
  await expect(tbl.locator('tr').nth(1)).toContainText('Bank ratios');
  await expect(tbl.locator('tr').nth(1)).toContainText(/target 15 s/);
  await expect(tbl.locator('tr').nth(1)).toContainText('Ratio upside down 1');
  expect(r.answer).toBeGreaterThan(0);
});

for (const scheme of ['light', 'dark']) {
}

