// The bugs found in the first real Today session (2026-12-25).
const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/stats.js');
const T = require('../js/today.js');
const G = require('../js/generator.js');
const K = require('../js/skills.js');
const Decks = require('../js/decks.js');
const Store = require('../js/storage.js');

const at = '2026-12-25T19:37:00.000Z';
const round = (mode, extra) => Object.assign({ id: mode + Math.random(), startedAt: at, mode, score: 5, settings: { duration: 60 }, questions: [] }, extra);
const tag = { budget: 10, block: 0, kind: 'warmup' };

test('1: net rounds are the interview sim and deck sprints, whose end screens stay', () => {
  assert.strictEqual(S.isNet(round('INTERVIEW')), true);
  assert.strictEqual(S.isNet(round('LEARN', { settings: { lesson: 'proba-sprint-120' }, questions: [{ op: 'pb' }] })), true);
  assert.strictEqual(S.isNet(round('LEARN', { settings: { lesson: 'proba-learn' }, questions: [{ op: 'pb' }] })), false);
  for (const m of ['WTABLES', 'P3', 'NORMAL120', 'FINANCE']) assert.strictEqual(S.isNet(round(m)), false, m);
});

test('2: a Today round is never extra, even after a finished Road to 60 session', () => {
  const r = T.stamp(round('WTABLES', { extra: true }), [], tag);
  assert.strictEqual(r.extra, undefined);
  assert.deepStrictEqual(r.today, tag);
  assert.strictEqual(T.stamp(round('P3'), [], null).extra, undefined);
});

test('2: stored Today rounds lose extra on load; other extra rounds keep it', () => {
  const data = Store.migrate({ schemaVersion: 3, rounds: [round('INTERVIEW', { id: 'a', extra: true, today: tag }), round('P3', { id: 'b', extra: true })] });
  const by = Object.fromEntries(data.rounds.map((r) => [r.id, r]));
  assert.strictEqual(by.a.extra, undefined);
  assert.strictEqual(by.b.extra, true);
  assert.strictEqual(S.sessionsForMode(data.rounds, 'INTERVIEW').length, 1);
  assert.strictEqual(K.readiness(data.rounds, 'numtest', '2026-12-25').lastDay, S.dayKey(at));
});

test('3: no question twice in an interview round', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const gen = G.makeInterviewGenerator(G.mulberry32(seed)), seen = new Set();
    for (let i = 0; i < 80; i++) seen.add(gen.next().shown);
    assert.strictEqual(seen.size, 80, 'seed ' + seed);
  }
});

test('3: a sprint only draws cards whose question has not been shown', () => {
  const cards = [{ id: 'a', prompt: 'x' }, { id: 'b', prompt: 'x' }, { id: 'c', prompt: 'y' }];
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  require('../js/proba.js');   // registers the Probability deck
  const PB = Decks.api(Decks.get('proba'));
  assert.deepStrictEqual(PB.unasked(cards, ['a'], byId).map((c) => c.id), ['c']);
  assert.deepStrictEqual(PB.unasked(cards, ['a', 'c'], byId), []);
});

test('4: estimates are one in five, and the hint states a true range', () => {
  const gen = G.makeInterviewGenerator(G.mulberry32(7)), count = {};
  for (let i = 0; i < 45; i++) { const q = gen.next(); count[q.type] = (count[q.type] || 0) + 1; }
  assert.deepStrictEqual(count, { int: 9, dec: 9, frac: 9, pct: 9, mag: 9 });
  assert.match(G.ESTIMATE_HINT, /±5%/);
  const q = { answer: 101 * 9, rel: 0.05 };
  assert.ok(G.checkInterview(q, '864') && G.checkInterview(q, '954') && !G.checkInterview(q, '860') && !G.checkInterview(q, '960'));
});

test('a skip in a probability sprint is not a miss, and the sprint counts in accuracy with penalties', () => {
  const q = (o) => Object.assign({ op: 'pb', correct: true, wrongAttempts: 0, timeMs: 1000 }, o);
  const sprint = () => round('LEARN', { score: 5, settings: { lesson: 'proba-sprint-60', duration: 60, penalty: 1 },
    questions: [q(), q(), q(), q(), q(), q({ correct: false, skipped: true }), q({ correct: false, skipped: true })] });
  // five right, two skipped: accuracy 1, net 5 of a target 10
  assert.strictEqual(K.readiness([sprint(), sprint(), sprint()], 'proba', '2026-12-25').value, 80);
  assert.strictEqual(K.penalised(sprint()), true);
  assert.strictEqual(K.penalised(round('INTERVIEW')), true);
  assert.strictEqual(K.penalised(round('LEARN', { settings: { lesson: 'deck-trig-sprint-60' }, questions: [q()] })), false);
});

test('a Taylor sprint never shows a question twice, and ends when there is nothing new', () => {
  const TY = require('../js/taylor.js');
  const st = TY.settings({ tiers: [1], types: ['f2dl', 'dl2f', 'est'], from: 2, to: 3 }), rng = G.mulberry32(3);
  const items = TY.pickSet(TY.pool(st), [], [], S.dayKey, rng, 400), seen = {};
  let i = 0, n = 0, got;
  while ((got = TY.unasked(items, i, seen, st, rng))) {
    assert.ok(!seen[got.q.promptText], got.q.promptText);
    seen[got.q.promptText] = 1; i = got.next; n++;
    assert.ok(n <= 400);
  }
  assert.ok(n > 20 && n < 400, String(n));
});
