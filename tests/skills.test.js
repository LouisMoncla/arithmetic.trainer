const test = require('node:test');
const assert = require('node:assert');
const K = require('../js/skills.js');
const S = require('../js/stats.js');

const today = '2026-12-25';
let n = 0;
const round = (mode, score, settings, questions, day) => ({ id: 'r' + n++, startedAt: (day || today) + 'T10:00:00.000Z', mode, score, settings: settings || { duration: 60 }, questions: questions || [] });
const q = (o) => Object.assign({ correct: true, wrongAttempts: 0, timeMs: 1000 }, o);

test('registry: unique ids, every mode opens something, soon skills have no modes', () => {
  const ids = K.SKILLS.map((s) => s.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const s of K.SKILLS) {
    assert.strictEqual(new Set(s.modes.map((m) => m.id)).size, s.modes.length, s.id);
    if (s.status === 'soon') assert.strictEqual(s.modes.length, 0, s.id);
    else assert.ok(s.modes.length, s.id);
    for (const m of s.modes) assert.ok((m.launch || m.route) && ['practice', 'test'].includes(m.kind) && ['auto', 'net'].includes(m.scoring), m.id);
  }
});

test('every stored mode belongs to one skill or to none', () => {
  const of = (mode, settings, extra) => K.skillOf(Object.assign(round(mode, 1, settings), extra));
  for (const m of ['P2', 'P3', 'NORMAL120', 'TABLES', 'WTABLES', 'CUSTOM', 'R60']) assert.strictEqual(of(m, { drill: 'comp' }), 'arith', m);
  assert.strictEqual(of('DRILL', { ops: [] }), 'arith');
  assert.strictEqual(of('DRILL', { types: ['sq5'] }), 'tricks');
  assert.strictEqual(of('INTERVIEW', { count: 80 }), 'numtest');
  assert.strictEqual(of('FINANCE', { kind: 'sprint' }), 'fin');
  assert.strictEqual(of('LEARN', { lesson: 'proba-sprint-60' }), 'proba');
  assert.strictEqual(of('LEARN', { types: ['x11'] }), 'tricks');
  assert.strictEqual(of('LEARN', { lesson: 'taylor-learn' }), null);
  assert.strictEqual(of('MATRIX', { lo: 0, hi: 9 }), 'tricks');
  assert.strictEqual(K.skillOf(Object.assign(round('EXTERNAL', 40), { linkedMode: 'NORMAL120' })), 'arith');
});

test('accuracy, attempt rate and "a skip would have been better"', () => {
  const qs = [q(), q(), q({ correct: false, timeMs: 5000 }), q({ correct: false, timeMs: 900 }), q({ correct: false, skipped: true })];
  const t = S.tally(round('INTERVIEW', 0, {}, qs));
  assert.strictEqual(t.net, 0);
  assert.strictEqual(S.accuracyRate(t), 0.5);
  assert.strictEqual(S.attemptRate(t), 0.8);
  assert.deepStrictEqual(S.shouldSkip(qs), [qs[2]]);
  assert.strictEqual(S.accuracyRate({ right: 0, wrong: 0, skipped: 1, open: 0 }), null);
});

test('readiness: not enough data below 3 rounds, never a 0 or 100 stand-in', () => {
  assert.strictEqual(K.readiness([], 'numtest', today).value, null);
  const two = [round('NORMAL120', 60, { duration: 120 }), round('NORMAL120', 60, { duration: 120 })];
  assert.strictEqual(K.readiness(two, 'arith', today).value, null);
});

test('arithmetic is the 120 s benchmark against 60, from any source and any age', () => {
  const rounds = [30, 30, 30].map((s) => round('NORMAL120', s, { duration: 120 }, [], '2026-09-01'));
  assert.strictEqual(K.readiness(rounds, 'arith', today).value, 50);
  rounds.push(round('P3', 99));   // other arithmetic rounds do not count
  assert.strictEqual(K.readiness(rounds, 'arith', today).value, 50);
});

test('numerical test: 60% accuracy and 40% net against 60 of 80, inside 14 days', () => {
  const qs = [];
  for (let i = 0; i < 30; i++) qs.push(q());
  for (let i = 0; i < 10; i++) qs.push(q({ correct: false }));
  const r = () => round('INTERVIEW', 20, { count: 80, negMark: 1 }, qs);
  // accuracy 0.75, net 20 of a target 60
  assert.strictEqual(K.readiness([r(), r(), r()], 'numtest', today).value, Math.round((0.6 * 0.75 + 0.4 / 3) * 100));
  const old = [1, 2, 3].map(() => Object.assign(r(), { startedAt: '2026-11-01T10:00:00.000Z' }));
  assert.strictEqual(K.readiness(old, 'numtest', today).value, null);
});

test('auto modes: first-try accuracy with the score target, so typos count', () => {
  const clean = () => round('SQUARES', 30, { duration: 60 }, [q(), q()]);
  assert.strictEqual(K.readiness([clean(), clean(), clean()], 'tricks', today).value, 100);
  const sloppy = () => round('SQUARES', 15, { duration: 60 }, [q(), q({ wrongAttempts: 1 })]);
  assert.strictEqual(K.readiness([sloppy(), sloppy(), sloppy()], 'tricks', today).value, 50);
});
