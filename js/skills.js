/*
 * skills.js — the skill registry and readiness. Pure: no DOM. Every screen reads SKILLS; add a skill or a mode here.
 * A mode either launches a round ({ launch: <startMode id> }) or opens a page ({ route: <hash> }).
 */
(function () {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var S = node ? require('./stats.js') : window.AT.Stats;

  // Targets: what a strong round looks like (edit freely). Arithmetic is measured on the 120 s benchmark only.
  var TARGETS = {
    benchmark: 60,           // Zetamac 120 s
    netRatio: 0.75,          // numerical test: net score / questions (60 of 80)
    SQUARES: 30, PERCENT: 20, TRICKS: 20, COMBI: 30, MATRIX: 20,   // per 60 s
    finance: 10, proba: 10   // sprint score per 60 s
  };
  var LAST_ROUNDS = 10, WINDOW_DAYS = 14, MIN_ROUNDS = 3;

  var SKILLS = [
    { id: 'arith', name: 'Arithmetic', blurb: 'Zetamac, tables and Road to 60.', interviewWhy: 'Online assessments open with timed arithmetic.', status: 'live', modes: [
      { id: 'zetamac', label: 'Zetamac', desc: '60 s or 120 s, all four operations', kind: 'practice', scoring: 'auto', route: 'train/arith' },
      { id: 'tables', label: 'Tables', desc: 'Weighted or not', kind: 'practice', scoring: 'auto', route: 'train/arith' },
      { id: 'foundations', label: 'Foundations', desc: '× and ÷, one number up to 100', kind: 'practice', scoring: 'auto', launch: 'P2' },
      { id: 'custom', label: 'Custom', desc: 'Your own operations and ranges', kind: 'practice', scoring: 'auto', route: 'train/arith' },
      { id: 'road', label: 'Road to 60', desc: 'A planned session towards 60 on 120 s', kind: 'practice', scoring: 'auto', route: 'train/arith/road' }] },
    { id: 'numtest', name: 'Numerical test', blurb: 'Decimals, fractions, percentages and estimates, with penalties.', interviewWhy: 'Trading firms score wrong answers against you.', status: 'live', modes: [
      { id: 'sim', label: 'Interview sim', desc: '80 questions in 8 minutes, penalty for a wrong answer', kind: 'test', scoring: 'net', launch: 'INTERVIEW' }] },
    { id: 'seq', name: 'Sequences and patterns', blurb: 'Find the next term.', interviewWhy: 'A standard section of trading assessments.', status: 'soon', modes: [] },
    { id: 'estim', name: 'Estimation', blurb: 'Good ranges fast.', interviewWhy: 'Shows how you reason when you cannot calculate.', status: 'soon', modes: [] },
    { id: 'proba', name: 'Probability and EV', blurb: 'Counting, conditioning, expectation.', interviewWhy: 'The core of trading interviews.', status: 'live', modes: [
      { id: 'cards', label: 'Probability cards', desc: 'Learn untimed, or sprint 60 or 120 s', kind: 'practice', scoring: 'auto', route: 'learn/proba' }] },
    { id: 'mm', name: 'Market making', blurb: 'Quote, update, manage risk.', interviewWhy: 'The game most final rounds are built around.', status: 'soon', modes: [] },
    { id: 'fin', name: 'Finance maths', blurb: 'Rates, returns, options and quick calculations.', interviewWhy: 'Banks and funds test these on the spot.', status: 'live', modes: [
      { id: 'finance', label: 'Sprints, practice and intuition', desc: 'Choose the family and the length', kind: 'practice', scoring: 'auto', route: 'train/fin' }] },
    { id: 'tricks', name: 'Mental tricks', blurb: 'Squares, percentages, shortcuts and counting.', interviewWhy: 'Shortcuts buy time on every other question.', status: 'live', modes: [
      { id: 'squares', label: 'Squares', desc: '11² to 30², and squares near 50 and 100', kind: 'practice', scoring: 'auto', launch: 'SQUARES' },
      { id: 'percent', label: '% and fractions', desc: 'Percentages, fractions and decimals', kind: 'practice', scoring: 'auto', launch: 'PERCENT' },
      { id: 'mixed', label: 'Mixed tricks', desc: '× 11, × 25, near 100, squares', kind: 'practice', scoring: 'auto', launch: 'TRICKS' },
      { id: 'combi', label: 'Combinatorics', desc: 'n! and n choose k, n up to 10', kind: 'practice', scoring: 'auto', launch: 'COMBI' },
      { id: 'matrices', label: 'Matrices', desc: '2 × 2 matrix products', kind: 'practice', scoring: 'auto', route: 'train/tricks/matrices' }] }
  ];

  function get(id) { return SKILLS.filter(function (s) { return s.id === id; })[0] || null; }
  function live() { return SKILLS.filter(function (s) { return s.status === 'live'; }); }

  // The skill a saved round trains, or null (study rounds such as Taylor or linear algebra).
  function skillOf(round) {
    var m = S.effMode(round) || '';
    if (/^(P2|P3|NORMAL120|TABLES|WTABLES|CUSTOM)$/.test(m) || /^R60/.test(m)) return 'arith';
    if (m === 'DRILL') return round.settings && round.settings.types ? 'tricks' : 'arith';
    if (/^INTERVIEW/.test(m)) return 'numtest';
    if (/^FINANCE/.test(m)) return 'fin';
    if (/^LEARN-proba/.test(m)) return 'proba';
    if (/^(SQUARES|PERCENT|TRICKS|COMBI)$/.test(m) || /^MATRIX/.test(m)) return 'tricks';
    if (/^LEARN-(taylor|linalg)/.test(m) || !/^LEARN-/.test(m)) return null;
    var types = round.settings && round.settings.types;
    return types || m === 'LEARN-fractions' ? 'tricks' : null;
  }

  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function daysBefore(today, iso) { return Math.round((Date.parse(today) - Date.parse(S.dayKey(iso))) / 86400000); }

  // The target a round's score is held against, or null.
  function targetOf(round) {
    var m = S.effMode(round), per = (round.settings && round.settings.duration || 60) / 60;
    if (TARGETS[m]) return TARGETS[m] * per;
    if (/^MATRIX/.test(m)) return TARGETS.MATRIX * per;
    if (/^FINANCE-sprint/.test(m)) return TARGETS.finance * per;
    if (/^LEARN-proba-sprint/.test(m)) return TARGETS.proba * per;
    return null;
  }

  // The rounds "accuracy with penalties" counts: the numerical test (blocks and reviews too) and probability sprints.
  function penalised(round) { return S.isNet(round) && /^(numtest|proba)$/.test(skillOf(round)); }

  // One round as 0–1: accuracy (60%) and score against the target (40%); accuracy alone when there is no target.
  function roundValue(round) {
    var qs = (round.questions || []).filter(function (q) { return !q.unanswered; });
    if (skillOf(round) === 'numtest') {
      var t = S.tally(round, round.settings.negMark);
      if (!t || !(t.right + t.wrong)) return null;
      return 0.6 * S.accuracyRate(t) + 0.4 * clamp(t.net / ((round.settings.count || 80) * TARGETS.netRatio));
    }
    // Probability, like the numerical test: a skip is neither right nor a miss.
    if (skillOf(round) === 'proba') qs = qs.filter(function (q) { return !q.skipped; });
    if (!qs.length) return null;
    var clean = qs.filter(function (q) { return !q.skipped && !q.learned && !S.isWrong(q); }).length / qs.length;
    var target = targetOf(round);
    return target ? 0.6 * clean + 0.4 * clamp(round.score / target) : clean;
  }

  // { value: 0–100 or null (not enough data), n, lastDay } for one skill.
  function readiness(rounds, id, today) {
    var mine = rounds.filter(function (r) { return skillOf(r) === id; }).sort(function (a, b) { return a.startedAt < b.startedAt ? -1 : 1; });
    var lastDay = mine.length ? S.dayKey(mine[mine.length - 1].startedAt) : null;
    var vals;
    if (id === 'arith') {   // the 120 s benchmark from any source; no 14-day cut, a weekly benchmark is only 2 rounds
      vals = mine.filter(function (r) { return S.effMode(r) === 'NORMAL120'; }).slice(-LAST_ROUNDS).map(function (r) { return r.score / TARGETS.benchmark; });
    } else {
      vals = mine.filter(function (r) { return daysBefore(today, r.startedAt) < WINDOW_DAYS && !(r.settings && r.settings.review); })
        .slice(-LAST_ROUNDS).map(roundValue).filter(function (v) { return v !== null; });
    }
    var n = vals.length;
    return { value: n < MIN_ROUNDS ? null : Math.round(clamp(S.mean(vals)) * 100), n: n, lastDay: lastDay };
  }

  var api = { SKILLS: SKILLS, TARGETS: TARGETS, MIN_ROUNDS: MIN_ROUNDS, get: get, live: live, skillOf: skillOf, penalised: penalised, readiness: readiness, roundValue: roundValue };
  if (node) module.exports = api;
  else window.AT.Skills = api;
})();
