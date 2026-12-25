// Net score (right − penalty × wrong) and the `skipped` flag, for the question records each round type saves.
const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/stats.js');
const Store = require('../js/storage.js');

const at = '2026-12-25T10:00:00.000Z';
const round = (mode, questions, score) => ({ id: mode + '-1', startedAt: at, mode, score: score === undefined ? 0 : score, settings: {}, questions });
// One skipped question, shaped as each kind of round writes it.
const SKIPPED = {
  zetamac: { op: 'add', a: 2, b: 3, answer: 5, timeMs: 900, wrongAttempts: 0, unanswered: true, skipped: true },
  trick: { op: 'tr', type: 'sq5', a: 65, answer: 4225, timeMs: 900, wrongAttempts: 0, unanswered: true, skipped: true },
  matrix: { op: 'mx', a: [1, 2, 3, 4], b: [1, 0, 0, 1], timeMs: 900, wrongAttempts: 0, unanswered: true, skipped: true },
  finance: { op: 'fin', tpl: 'pct.of', seed: 1, given: null, correct: false, skipped: true, timeMs: 900, wrongAttempts: 0 },
  interview: { op: 'iv', type: 'int', given: null, correct: false, skipped: true, timeMs: 900, wrongAttempts: 0 },
  deck: { op: 'pb', id: 'L1-1', correct: false, skipped: true, timeMs: 900, wrongAttempts: 0 },
  taylor: { op: 'ty', key: 'exp', correct: false, skipped: true, unanswered: true, timeMs: 900, wrongAttempts: 0 },
  linalg: { op: 'la', drill: 'tr', seed: 1, given: '', correct: false, skipped: true, unanswered: true, timeMs: 900 }
};

test('every round type keeps skipped through loading, and it costs nothing', () => {
  const data = Store.migrate({ schemaVersion: 3, rounds: Object.entries(SKIPPED).map(([mode, q]) => round(mode, [q])) });
  const again = Store.migrate(JSON.parse(JSON.stringify(data)));
  assert.strictEqual(again.rounds.length, Object.keys(SKIPPED).length);
  for (const r of again.rounds) {
    assert.strictEqual(r.questions[0].skipped, true, r.mode);
    assert.deepStrictEqual(S.tally(r), { right: 0, wrong: 0, skipped: 1, open: 0, net: 0 }, r.mode);
  }
});

test('net is right minus wrong by final outcome; time up, skips and paused questions are neither', () => {
  const qs = [
    { correct: true, wrongAttempts: 0 },
    { wrongAttempts: 2 },                                   // zetamac: a typo fixed before the answer went in
    { correct: true, wrongAttempts: 1 },                    // finance: right on the second Enter
    { correct: false, wrongAttempts: 1 },                   // interview: a wrong answer
    { noPoint: true, wrongAttempts: 1 },                    // accuracy round: the point was lost
    { unanswered: true, missed: true },                     // old accuracy round
    { skipped: true, unanswered: true },
    { learned: true, correct: false },
    { unanswered: true },                                   // the clock cut it off
    { unanswered: true, correct: false }                    // the same, in Finance
  ];
  assert.deepStrictEqual(S.tally(round('MIX', qs)), { right: 3, wrong: 3, skipped: 2, open: 2, net: 0 });
  assert.strictEqual(S.tally(round('MIX', qs), 0.25).net, 2.25);
  assert.strictEqual(S.tally(round('MIX', qs), 0).net, 3);
});

test('it never touches the stored score, and a round with no questions has no tally', () => {
  const r = round('P3', [{ correct: false }], 17);
  S.tally(r);
  assert.strictEqual(r.score, 17);
  assert.strictEqual(S.tally(round('EXTERNAL', [], 40)), null);
});
