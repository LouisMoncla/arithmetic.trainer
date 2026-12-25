/*
 * today.js — the daily session: which blocks, in what order, and where you are in them. Pure.
 * A session round carries round.today = { budget, block, kind } (never round.coach, which is Road to 60's).
 * The plan is computed only from rounds saved before the session's first round, so it cannot change half way:
 * a reload or a sync rebuilds the same blocks. Nothing else is stored.
 */
(function () {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var S = node ? require('./stats.js') : window.AT.Stats;
  var K = node ? require('./skills.js') : window.AT.Skills;

  var BUDGETS = [10, 20, 30];
  var TEST_EVERY_DAYS = 7, REVIEW_DAYS = 7, REVIEW_MAX = 20;
  var SKILL_BLOCKS = 'numtest proba fin tricks'.split(' ');   // arithmetic only joins when it is your weakest

  function mode(id) { return { type: 'mode', id: id }; }
  function times(n, x) { var out = []; for (var i = 0; i < n; i++) out.push(x); return out; }
  // The rounds of one skill block, about 6 minutes.
  function steps(skill) {
    if (skill === 'numtest') return [{ type: 'interview', count: 60, duration: 360 }];
    if (skill === 'fin') return times(2, { type: 'finance', duration: 180 });
    if (skill === 'proba') return times(3, { type: 'proba', duration: 120 });
    if (skill === 'tricks') return ['SQUARES', 'PERCENT', 'TRICKS', 'SQUARES', 'PERCENT', 'TRICKS'].map(mode);
    return times(5, mode('P2'));
  }

  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
  function byStart(a, b) { return a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : 0; }

  // Skills for the next session, most in need first: not practised on either of your last 2 days of practice (oldest
  // first), then lowest readiness (not enough data counts as middling: neither weak nor strong).
  function ranked(before, day) {
    var lastDays = [];
    before.slice().sort(byStart).forEach(function (r) { var d = S.dayKey(r.startedAt); if (d < day && lastDays.indexOf(d) < 0) lastDays.push(d); });
    lastDays = lastDays.slice(-2);
    var info = {};
    K.live().forEach(function (s) { info[s.id] = K.readiness(before, s.id, day); });
    var ids = SKILL_BLOCKS.slice();
    var arith = info.arith.value;
    if (arith !== null && ids.every(function (id) { return info[id].value === null || info[id].value > arith; })) ids.push('arith');
    return ids.map(function (id, i) {
      var r = info[id], overdue = !r.lastDay || (lastDays.length === 2 && r.lastDay < lastDays[0]);
      return { id: id, i: i, overdue: overdue, value: r.value === null ? 50 : r.value, last: r.lastDay || '' };
    }).sort(function (a, b) {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      if (a.overdue && a.last !== b.last) return a.last < b.last ? -1 : 1;
      return a.value - b.value || (a.last < b.last ? -1 : a.last > b.last ? 1 : 0) || a.i - b.i;
    }).map(function (x) { return x.id; });
  }

  // Questions you got wrong in the last 7 days that can be asked again as typed questions (newest first, each once).
  // Arithmetic, tricks and numerical test questions; finance, probability and matrices are not replayed here.
  function reviewPool(before, day) {
    var out = [], seen = {};
    before.slice().sort(byStart).reverse().forEach(function (r) {
      if (daysBetween(S.dayKey(r.startedAt), day) > REVIEW_DAYS) return;
      (r.questions || []).forEach(function (q) {
        if (!/^(add|sub|mul|div|iv|tr)$/.test(q.op) || q.skipped || q.unanswered || !S.isWrong(q)) return;
        if (!q.shown || typeof q.answer !== 'number' || seen[q.shown]) return;
        if (q.op === 'tr' && /^(dec2frac|fracadd|fracsub|fd|df)$/.test(q.type)) return;   // answered as a fraction or rounded: a typed check would be wrong
        if (q.op === 'iv' && q.type === 'mag' && !q.rel) return;   // an old estimate: its accepted range was not saved
        seen[q.shown] = 1;
        out.push({ op: 'iv', type: q.op === 'iv' ? q.type : 'int', shown: q.shown, answer: q.answer,
          answerText: q.answerText !== undefined ? q.answerText : String(q.answer), keys: [], tol: q.tol, rel: q.rel });
      });
    });
    return out.slice(0, REVIEW_MAX);
  }

  function skillBlock(id) { var s = K.get(id); return { kind: 'skill', skill: id, label: s.name, steps: steps(id) }; }

  function blocksFor(before, day, budget) {
    var warm = budget === 10
      ? [{ kind: 'warmup', skill: 'arith', label: 'Warm-up: weighted tables', steps: [mode('WTABLES')] },
         { kind: 'warmup', skill: 'arith', label: 'Warm-up: Zetamac 60 s', steps: [mode('P3')] }]
      : [{ kind: 'warmup', skill: 'arith', label: 'Warm-up: weighted tables', steps: times(2, mode('WTABLES')) },
         { kind: 'warmup', skill: 'arith', label: 'Warm-up: Zetamac 60 s', steps: times(2, mode('P3')) }];
    var order = ranked(before, day), n = budget === 10 ? 1 : budget === 20 ? 2 : 3;
    var tested = before.some(function (r) { return r.today && r.today.kind === 'test' && daysBetween(S.dayKey(r.startedAt), day) < TEST_EVERY_DAYS; });
    var test = budget === 30 && !tested, main = [];
    if (test) {
      order = order.filter(function (id) { return id !== 'numtest'; });
      main = order.slice(0, n - 1).map(skillBlock);
      main.push({ kind: 'test', skill: 'numtest', label: 'Weekly test: the full interview sim', steps: [{ type: 'interview', count: 80, duration: 480 }] });
    } else main = order.slice(0, n).map(skillBlock);
    var out = warm.concat(main);
    var pool = budget === 10 ? [] : reviewPool(before, day);
    if (pool.length) out.push({ kind: 'review', skill: null, label: 'Review: ' + pool.length + (pool.length === 1 ? ' question you missed' : ' questions you missed'),
      steps: [{ type: 'review', count: pool.length, duration: 120, questions: pool }] });
    if (test) out.push({ kind: 'benchmark', skill: 'arith', label: 'Weekly benchmark: Zetamac 120 s', steps: [mode('NORMAL120')] });
    return out;
  }

  // The state of a day's session. `chosen` is the budget picked on the page; once a round is saved, that one holds.
  function session(rounds, day, chosen) {
    var mine = rounds.filter(function (r) { return r.today && S.dayKey(r.startedAt) === day; }).sort(byStart);
    var budget = mine.length ? mine[0].today.budget : (BUDGETS.indexOf(chosen) >= 0 ? chosen : 20);
    var before = mine.length ? rounds.filter(function (r) { return r.startedAt < mine[0].startedAt; }) : rounds;
    var next = null;
    var blocks = blocksFor(before, day, budget).map(function (b, i) {
      b.rounds = mine.filter(function (r) { return r.today.block === i; });
      b.done = b.rounds.length >= b.steps.length;
      if (!b.done && !next) next = { block: i, step: b.rounds.length };
      return b;
    });
    return { day: day, budget: budget, started: mine.length > 0, blocks: blocks, next: next, done: !next, rounds: mine };
  }

  // What a saved round gets from Today. A session round carries its tag and is never extra, whatever Road to 60 says
  // (its own "extra" is about its own session). Any other non-Road round played after today's session is done is extra.
  function stamp(round, rounds, tag) {
    if (tag) { round.today = tag; delete round.extra; return round; }
    if (round.coach) return round;
    var s = session(rounds, S.dayKey(round.startedAt));
    if (s.started && s.done) round.extra = true;
    return round;
  }

  var api = { stamp: stamp, BUDGETS: BUDGETS, ranked: ranked, reviewPool: reviewPool, session: session };
  if (node) module.exports = api;
  else window.AT.Today = api;
})();
