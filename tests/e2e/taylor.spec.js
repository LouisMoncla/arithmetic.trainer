// Learn › Taylor expansions: the lesson page, a Learn session (1–6, H, Enter, Esc), a sprint (timer, penalty, Tab),
// the settings changing the pool, the maths drawn offline, and the layout at 1366 and 390.
const { test, expect } = require('@playwright/test');
const { openApp, rounds, jump, endRound } = require('./helpers');

const keyOf = (page) => page.getByTestId('taylor-question').getAttribute('data-key');

test('Learn opens from the Learn tab; maths drawn offline; 1–6 answer, H shows the method first, Enter moves on, Esc saves @smoke', async ({ page }) => {
  const external = [];
  page.on('request', (r) => { if (!r.url().startsWith('file:')) external.push(r.url()); });
  await openApp(page, 'learn');
  await page.getByTestId('learn-lesson-taylor').click();
  await expect(page).toHaveURL(/#learn\/taylor$/);
  await expect(page.getByTestId('learn-title')).toHaveText('Taylor expansions');
  await expect(page.getByTestId('taylor-grid-1').locator('li')).toHaveCount(24);
  await expect(page.getByTestId('taylor-grid-1').locator('li.unseen')).toHaveCount(24);
  await expect(page.getByTestId('taylor-grid-1').locator('math').first()).toBeVisible();   // MathML, no library

  await page.keyboard.press('Enter');
  const q = page.getByTestId('taylor-question');
  await expect(q).toBeVisible();
  await expect(q.locator('.opt')).toHaveCount(6);
  await expect(q.locator('math').first()).toBeVisible();
  await expect(page.getByTestId('taylor-hint')).toHaveCount(0);
  await page.keyboard.press('h');
  await expect(page.getByTestId('taylor-hint')).toContainText('Method.');
  const first = await keyOf(page);
  await page.keyboard.press('3');
  await expect(page.getByTestId('taylor-result')).toBeVisible();
  await expect(q.locator('.opt.right')).toHaveCount(1);   // the right one is marked, whatever was picked
  await expect(page.getByTestId('taylor-result').locator('math').first()).toBeVisible();   // the full expansion
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('taylor-result')).toHaveCount(0);
  await expect(page.locator('.page-head .sub')).toContainText('Question 2 of 20');
  await page.keyboard.press('1');
  await page.keyboard.press('Escape');   // finish: saved, then the score

  await expect(page.getByTestId('end-score')).toBeVisible();
  await expect(page.getByTestId('taylor-review').locator('tr')).toHaveCount(3);
  const saved = (await rounds(page)).filter((r) => r.mode === 'LEARN');
  expect(saved).toHaveLength(1);
  expect(saved[0].settings.lesson).toBe('taylor-learn');
  expect(saved[0].questions).toHaveLength(2);
  expect(saved[0].questions[0]).toMatchObject({ op: 'ty', key: first, chosenIndex: 2, hinted: true });
  expect(saved[0].questions[1].hinted).toBe(false);
  expect(saved[0].score).toBe(saved[0].questions.filter((x) => x.correct).length);
  expect(external).toEqual([]);   // nothing loaded from the network
});

test('Sprint: a 60 s clock, +1 / −1, Tab skips with no cost, no feedback, the review at the end, saved under its own mode', async ({ page }) => {
  await openApp(page, 'learn/taylor');
  await page.keyboard.press('f');
  await expect(page.getByTestId('taylor-timer')).toHaveText('60');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press(String(1 + (i % 6)));
    await expect(page.getByTestId('taylor-result')).toHaveCount(0);   // no feedback in a sprint
  }
  await page.keyboard.press('Tab');
  await jump(page, 20000);   // one step: the sprint's 100 ms timer fires once, not 200 times
  await expect(page.getByTestId('taylor-timer')).toHaveText(/^4\d$/);
  await endRound(page, 41000);
  await expect(page.getByTestId('end-score')).toBeVisible();
  const r = (await rounds(page)).filter((x) => x.mode === 'LEARN')[0];
  expect(r.settings).toMatchObject({ lesson: 'taylor-sprint-60', duration: 60, penalty: 1 });
  expect(r.questions).toHaveLength(7);
  expect(r.questions[6]).toMatchObject({ skipped: true, unanswered: true, correct: false });
  const right = r.questions.filter((x) => x.correct).length, wrong = r.questions.filter((x) => !x.correct && !x.skipped).length;
  expect(r.score).toBe(right - wrong);
  await expect(page.getByTestId('end-score')).toHaveText(String(r.score).replace('-', '−'));
  await expect(page.getByTestId('taylor-review').locator('tr')).toHaveCount(8);
  await expect(page.getByTestId('taylor-review')).toContainText('Skipped');

  // in Stats, under the other modes, as its own mode
  await page.goto(page.url().replace(/#.*$/, '#stats/mode/LEARN-taylor-sprint-60'));
  await expect(page.getByTestId('stats-group-other')).toHaveJSProperty('open', true);
  await expect(page.getByTestId('stats-modes').getByRole('button', { name: 'Learn: Taylor sprint, 60 s', pressed: true })).toBeVisible();
});

