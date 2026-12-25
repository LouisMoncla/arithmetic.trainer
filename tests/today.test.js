const test = require('node:test');
const assert = require('node:assert');
const T = require('../js/today.js');

const day = '2026-12-25';
let n = 0;
const round = (mode, d, extra) => Object.assign({ id: 'r' + n++, startedAt: d + 'T10:00:' + String(n % 60).padStart(2, '0') + '.000Z', mode, score: 10, settings: { duration: 60 }, questions: [] }, extra);
const kinds = (s) => s.blocks.map((b) => b.kind);
const wrong = { op: 'mul', a: 7, b: 8, shown: '7 × 8', answer: 56, wrongAttempts: 1, timeMs: 900 };

test('each budget has its own shape; no review block with nothing to review', () => {
  assert.deepStrictEqual(kinds(T.session([], day, 10)), ['warmup', 'warmup', 'skill']);
  assert.deepStrictEqual(kinds(T.session([], day, 20)), ['warmup', 'warmup', 'skill', 'skill']);
  assert.deepStrictEqual(kinds(T.session([], day, 30)), ['warmup', 'warmup', 'skill', 'skill', 'test', 'benchmark']);
  const missed = [round('TABLES', '2026-12-23', { questions: [wrong] })];
  assert.deepStrictEqual(kinds(T.session(missed, day, 20)), ['warmup', 'warmup', 'skill', 'skill', 'review']);
  assert.strictEqual(T.session([], day, 45).budget, 20);
});

test('the weekly test is skipped when one was played in the last 7 days', () => {
  const done = [round('INTERVIEW', '2026-12-20', { today: { budget: 30, block: 4, kind: 'test' }, settings: { count: 80 } })];
  assert.deepStrictEqual(kinds(T.session(done, day, 30)), ['warmup', 'warmup', 'skill', 'skill', 'skill']);
});

test('the review replays each missed question once, and drops an old estimate it cannot mark', () => {
  const rounds = [round('TABLES', '2026-12-24', { questions: [wrong, wrong, { op: 'iv', type: 'mag', shown: '≈ 51 × 49', answer: 2499, correct: false }] })];
  assert.deepStrictEqual(T.reviewPool(rounds, day).map((q) => q.shown), ['7 × 8']);
  assert.deepStrictEqual(T.reviewPool([round('TABLES', '2026-12-01', { questions: [wrong] })], day), []);
});

test('rotation: a skill not practised lately comes first, then the weakest', () => {
  const squares = (d, score) => round('SQUARES', d, { score, questions: [{ timeMs: 1, wrongAttempts: 0 }] });
  const fin = (d) => round('FINANCE', d, { score: 1, settings: { kind: 'sprint', duration: 60 }, questions: [{ timeMs: 1, wrongAttempts: 2 }] });
  const rounds = [fin('2026-12-20'), squares('2026-12-22', 30), squares('2026-12-23', 30), squares('2026-12-24', 30)];
  const order = T.ranked(rounds, day);
  assert.deepStrictEqual(order, ['numtest', 'proba', 'fin', 'tricks']);   // never, never, days ago, yesterday
  assert.ok(!order.includes('arith'));
});

test('arithmetic joins only when it is the weakest', () => {
  const bench = [1, 2, 3].map(() => round('NORMAL120', '2026-12-24', { score: 6, settings: { duration: 120 } }));
  assert.ok(T.ranked(bench, day).includes('arith'));
});

test('mid-session: the budget and the blocks hold, and the next step is the first unfinished one', () => {
  const start = T.session([], day, 10);
  const played = [round('WTABLES', day, { today: { budget: 10, block: 0, kind: 'warmup' }, questions: [wrong] })];
  const later = T.session(played, day, 30);
  assert.strictEqual(later.budget, 10);
  assert.deepStrictEqual(later.blocks.map((b) => b.label), start.blocks.map((b) => b.label));
  assert.deepStrictEqual(later.next, { block: 1, step: 0 });
});

test('a session ends when every block has its rounds', () => {
  const rounds = [];
  for (let guard = 0; guard < 30; guard++) {
    const s = T.session(rounds, day, 30);
    if (s.done) break;
    rounds.push(round('P3', day, { today: { budget: 30, block: s.next.block, kind: s.blocks[s.next.block].kind } }));
  }
  assert.strictEqual(T.session(rounds, day, 30).done, true);
});
