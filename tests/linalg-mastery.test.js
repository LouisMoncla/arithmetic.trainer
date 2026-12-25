// Reflex targets, mastery states, the weakest drills and the misses to replay.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/linalg.js');

const day = (iso) => iso.slice(0, 10);
const round = (iso, qs, lesson = 'linalg-learn') => ({ mode: 'LEARN', startedAt: iso, settings: { lesson }, score: 0, questions: qs });
const q = (drill, o) => Object.assign({ op: 'la', drill, seed: 1, correct: true, timeMs: 5000 }, o);

test('every drill has a target of 5 to 60 seconds', () => {
  for (const d of L.IDS.concat(['chain'])) assert.ok(L.TARGET[d] >= 5 && L.TARGET[d] <= 60, d);
});

test('stats: the share within the target time, and the target itself', () => {
  const s = L.stats([round('2026-12-07T10:00:00Z', [q('eig2', { timeMs: 10000 }), q('eig2', { timeMs: 14000 }), q('eig2', { timeMs: 20000 }), q('eig2', { skipped: true, correct: false, timeMs: 1000 })])]);
  assert.equal(s.drill.eig2.target, 15); assert.equal(s.drill.eig2.timed, 3); assert.equal(s.drill.eig2.within, 2 / 3);
  assert.equal(s.drill.trdet.within, null);
});

test('states: unseen, weak, learning and mastered (3 clean answers within the target over the last 3 days)', () => {
  const clean = [q('eig2'), q('eig2'), q('eig2')];
  let st = L.states([round('2026-12-07T10:00:00Z', clean)], day);
  assert.equal(st.eig2, 'mastered'); assert.equal(st.trdet, 'unseen');
  assert.equal(L.states([round('2026-12-07T10:00:00Z', [q('eig2'), q('eig2')])], day).eig2, 'learning', 'only 2 answers');
  assert.equal(L.states([round('2026-12-07T10:00:00Z', [q('eig2'), q('eig2'), q('eig2'), q('eig2', { hinted: true })])], day).eig2, 'learning', 'a helped answer is not clean');
  assert.equal(L.states([round('2026-12-07T10:00:00Z', [q('eig2', { timeMs: 20000 }), q('eig2', { timeMs: 20000 }), q('eig2', { timeMs: 20000 })])], day).eig2, 'learning', 'right but slower than 15 s');
  assert.equal(L.states([round('2026-12-07T10:00:00Z', [q('eig2'), q('eig2', { correct: false }), q('eig2', { correct: false }), q('eig2')])], day).eig2, 'weak');
  // only the last 3 days with answers count: an old miss falls out of the window
  const rounds = [round('2026-12-01T10:00:00Z', [q('eig2', { correct: false })]), round('2026-12-04T10:00:00Z', clean), round('2026-12-05T10:00:00Z', [q('eig2')]), round('2026-12-06T10:00:00Z', [q('eig2')])];
  assert.equal(L.states(rounds, day).eig2, 'mastered');
  assert.equal(L.states([round('2026-12-07T10:00:00Z', [q('eig2', { skipped: true, correct: false })])], day).eig2, 'unseen', 'a skip is not an answer');
  assert.equal(L.states([{ mode: 'LEARN', startedAt: '2026-12-07T10:00:00Z', settings: { lesson: 'taylor-learn' }, questions: [q('eig2')] }], day).eig2, 'unseen', 'other lessons are ignored');
});

test('weakest: unseen drills first, then the least often right and the slowest', () => {
  assert.equal(L.weakest([], 5).length, 5);
  const rounds = [round('2026-12-07T10:00:00Z', L.IDS.flatMap((d) => (d === 'rank' ? [q(d, { correct: false }), q(d, { correct: false })] : d === 'eig2' ? [q(d, { timeMs: 40000 }), q(d, { timeMs: 40000 })] : [q(d), q(d)])))];
  assert.deepEqual(L.weakest(rounds, 2), ['rank', 'eig2']);   // wrong beats slow, both beat clean and quick
  const some = [round('2026-12-07T10:00:00Z', [q('eig2'), q('eig2'), q('eig2')])];
  assert.ok(!L.weakest(some, 5).includes('eig2'), 'the drill you know is not among the 5 weakest while others are unseen');
});

test('misses: the wrong and skipped questions not answered right since, oldest first, chain steps included, at most the limit', () => {
  const rounds = [
    round('2026-12-05T10:00:00Z', [q('eig2', { seed: 10, correct: false }), q('rank', { seed: 11, correct: false }), q('diag', { seed: 12, skipped: true, correct: false }), q('chain', { seed: 13, step: 2, correct: false })]),
    round('2026-12-06T10:00:00Z', [q('rank', { seed: 11 })]),                         // fixed later, first try
    round('2026-12-07T10:00:00Z', [q('eig2', { seed: 10, correct: true, hinted: true }), q('trdet', { seed: 14, correct: false })]) // helped: still a miss
  ];
  const m = L.misses(rounds, 20);
  assert.deepEqual(m.map((x) => x.drill + '/' + x.seed + '/' + (x.step || 0)), ['eig2/10/0', 'diag/12/0', 'chain/13/2', 'trdet/14/0']);
  assert.equal(L.misses(rounds, 2).length, 2);
  assert.deepEqual(L.misses([], 5), []);
  for (const x of m) assert.ok(L.make(x.drill, x.seed, x.step).answerText);   // each one rebuilds from its code
});
