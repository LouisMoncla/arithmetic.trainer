/*
 * progression.js — training steps P2 → P3 → P4, recommendation, and the text report for Claude.
 * Pure logic, no DOM.
 *
 * A session counts toward a step only if it has ≥ 3 rounds in that step's mode
 * (zetamac.com rounds entered manually count). A step is completed when 3 qualifying
 * sessions in a row have an average ≥ the threshold.
 */
(function () {
  'use strict';
  var AT = typeof window !== 'undefined' ? (window.AT = window.AT || {}) : {};
  var node = typeof module !== 'undefined';
  var S = node ? require('./stats.js') : AT.Stats;
  var Skills = typeof module !== 'undefined' && module.exports ? require('./skills.js') : window.AT.Skills;
  var G = node ? require('./generator.js') : AT.Generator;
  var CO = node ? require('./coach.js') : AT.Coach;

  var STEPS = [
    // `id` is stored (stepOverride, announced) and never shown; people see `n` and `name`.
    { id: 'P2', n: 1, name: 'Foundations', mode: 'P2', threshold: 18, desc: '× and ÷, 2–12 by 2–100, 60 s' },
    { id: 'P3', n: 2, name: G.MODES.P3.label, mode: 'P3', threshold: 25, desc: 'all four operations, 60 s' },
    { id: 'P4', n: 3, name: G.MODES.NORMAL120.label, mode: 'NORMAL120', threshold: 60, desc: 'all four operations, 120 s' }
  ];
  var MIN_ROUNDS = 3, IN_A_ROW = 3;

  var MODE_LABELS = {
    TABLES: 'Tables', WTABLES: 'Weighted tables', P2: 'Foundations', P3: G.MODES.P3.label, NORMAL120: G.MODES.NORMAL120.label, DRILL: 'Drill',
    INTERVIEW: 'Interview sim', 'INTERVIEW-short': 'Numerical block', 'INTERVIEW-review': 'Review', CUSTOM: 'Custom',
    SQUARES: 'Squares', PERCENT: '% and fractions', TRICKS: 'Mixed tricks', COMBI: 'Combinatorics', MATRIX: 'Matrices', FINANCE: 'Finance'
  };
  var FIN_KIND = { practice: 'Finance practice', intuition: 'Finance intuition', mixed: 'Finance interview mix' };

  // Name of a mode as S.effMode gives it, Learn rounds included ("LEARN-x11" → "Learn: × 11").
  function modeLabel(m) {
    var la = /^LEARN-linalg-(learn|chain|sprint-(\d+))$/.exec(m || '');   // Learn › Matrix reflexes: untimed Learn, exam chains, the sprints
    if (la) return la[2] ? 'Learn: Matrix reflexes, ' + la[2] + ' s' : la[1] === 'chain' ? 'Learn: Matrix reflexes, exam chains' : 'Learn: Matrix reflexes';
    var ty = /^LEARN-taylor-(learn|sprint-(\d+))$/.exec(m || '');   // the Taylor lesson: Learn sessions and sprints
    if (ty) return ty[2] ? 'Learn: Taylor sprint, ' + ty[2] + ' s' : 'Learn: Taylor expansions';
    var t = /^LEARN-(\w+)$/.exec(m || '');
    if (t) return 'Learn: ' + (t[1] === 'fractions' ? 'fractions by heart' : G.trickNames()[t[1]] || t[1]);
    var x = /^MATRIX-(m?\d+)_(m?\d+)-(\d+)$/.exec(m || '');   // "MATRIX-m9_9-60" → "Matrices, −9 to 9, 60 s"
    if (x) return 'Matrices, ' + x[1].replace('m', '−') + ' to ' + x[2].replace('m', '−') + ', ' + x[3] + ' s';
    var f = /^FINANCE-(sprint|practice|intuition|mixed)(?:-(\d+))?$/.exec(m || '');   // "FINANCE-sprint-120" → "Finance sprint, 120 s"
    if (f) return f[1] === 'sprint' ? 'Finance sprint, ' + (f[2] || 120) + ' s' : FIN_KIND[f[1]];
    var d = /^R60-([a-z]+)((?:-\d+)*)$/.exec(m || '');   // "R60-mult-7" → "Road to 60: × ÷ 7 drill"; "R60-mult-12-8-6" → "… × ÷ by 12, 8 and 6"
    if (d) return 'Road to 60: ' + G.drillLabel(d[1], d[2] ? d[2].slice(1).split('-').map(Number) : null);
    return MODE_LABELS[m] || m;
  }

  function qualifying(rounds, mode) {
    return S.sessionsForMode(rounds, mode).filter(function (s) { return s.scores.length >= MIN_ROUNDS; });
  }

  function stepProgress(rounds, step) {
    var q = qualifying(rounds, step.mode), run = 0, completed = false, completedAt = null;
    q.forEach(function (s) {
      if (s.stats.avg >= step.threshold) {
        run++;
        if (run >= IN_A_ROW && !completed) { completed = true; completedAt = s.number; }
      } else run = 0;
    });
    return { step: step, run: run, streak: Math.min(run, IN_A_ROW), completed: completed, completedAt: completedAt, qualifying: q };
  }

  // Current step = first not completed, unless overridden in Settings.
  function current(rounds, override) {
    var all = STEPS.map(function (st) { return stepProgress(rounds, st); });
    var idx = -1, allDone = false;
    if (override) idx = STEPS.map(function (s) { return s.id; }).indexOf(override);
    if (idx < 0) {
      for (var i = 0; i < all.length; i++) if (!all[i].completed) { idx = i; break; }
      if (idx < 0) { idx = all.length - 1; allDone = true; }
    }
    return { current: all[idx], all: all, allDone: allDone, overridden: idx >= 0 && !!override };
  }

  // Recommended mode for today: the current step's mode, with "warm-up first" if no Tables round today.
  // The warm-up is plain Tables until 150 of the 187 table facts are measured, then Weighted tables (S.tableCoverage).
  function recommend(rounds, info, todayKey) {
    var warm = rounds.some(function (r) { var m = S.effMode(r); return (m === 'TABLES' || m === 'WTABLES') && S.dayKey(r.startedAt) === todayKey; });
    var cover = S.tableCoverage(S.tableCells(rounds));
    return { mode: info.current.step.mode, warmup: !warm, warmMode: cover.ready ? 'WTABLES' : 'TABLES', coverage: cover };
  }

  function boxes(n) {
    var out = [];
    for (var i = 0; i < IN_A_ROW; i++) out.push(i < n ? '■' : '□');
    return out.join(' ');
  }

  function f1(x) { return x === null || x === undefined ? '–' : (Math.round(x * 10) / 10).toFixed(1); }

  function sec(ms) { return ms === null || ms === undefined ? '–' : (ms / 1000).toFixed(1); }
  function pct(x) { return x === null || x === undefined ? '–' : Math.round(x * 100) + '%'; }

  var REPORT_MODES = ['TABLES', 'WTABLES', 'P2', 'P3', 'NORMAL120', 'DRILL', 'INTERVIEW', 'CUSTOM', 'SQUARES', 'PERCENT', 'TRICKS', 'COMBI'];
  // REPORT_MODES plus every matrix variant played ("MATRIX-N9-60", …), in a stable order.
  function reportModes(rounds) {
    var mx = {}, fin = {}, iv = {};
    rounds.forEach(function (r) { if (r.mode === 'MATRIX') mx[S.effMode(r)] = 1; if (r.mode === 'FINANCE') fin[S.effMode(r)] = 1; if (r.mode === 'INTERVIEW' && S.effMode(r) !== 'INTERVIEW') iv[S.effMode(r)] = 1; });
    return REPORT_MODES.concat(Object.keys(iv).sort()).concat(Object.keys(mx).sort()).concat(Object.keys(fin).sort());
  }
  var OP_SYM = { add: '+', sub: '−', mul: '×', div: '÷', iv: 'interview sim', tr: 'tricks', mx: 'matrices', fin: 'finance' };

  /*
   * The Stats mode picker, grouped: { main: [entry], drills: [entry], other: [entry] }, entry = { id, label, variants: [mode] }.
   * main = the Zetamac modes, one entry each. drills = Road to 60 drills, every × ÷ mix ("R60-mult-…") in one entry.
   * other = everything else, with every matrix range, Finance kind and Learn lesson in one entry each.
   * Only the modes given (the played ones) appear, in their order.
   */
  var MAIN_MODES = ['TABLES', 'WTABLES', 'P2', 'P3', 'NORMAL120'];
  var GROUPED = [
    { re: /^R60-mult-/, id: 'R60-mult', label: 'Road to 60: × ÷ drill' },
    { re: /^MATRIX-/, id: 'MATRIX', label: 'Matrices' },
    { re: /^FINANCE-/, id: 'FINANCE', label: 'Finance' },
    { re: /^LEARN-/, id: 'LEARN', label: 'Learn' }
  ];
  function modeGroups(modes) {
    var out = { main: [], drills: [], other: [] }, byId = {};
    modes.forEach(function (m) {
      var list = MAIN_MODES.indexOf(m) >= 0 ? out.main : /^R60-/.test(m) ? out.drills : out.other;
      var g = GROUPED.filter(function (x) { return x.re.test(m); })[0];
      var id = g ? g.id : m;
      if (!byId[id]) { byId[id] = { id: id, label: g ? g.label : modeLabel(m), variants: [] }; list.push(byId[id]); }
      byId[id].variants.push(m);
    });
    Object.keys(byId).forEach(function (k) { if (byId[k].variants.length === 1) byId[k].label = modeLabel(byId[k].variants[0]); });
    return out;
  }

  /*
   * Plain-text coaching report to paste into a chat. Self-explanatory: it states the rules
   * before the numbers. Each list is capped so the whole stays at a few hundred lines.
   */
  // opts.proba = { cards, meta } replaces the Probability bank (tests). Probability rounds are left out of every section
  // but their own (rDecks): they are revision, not mental-math practice (S.isProba).
  function summary(data, nowMs, opts) {
    nowMs = nowMs || Date.now();
    var rounds = data.rounds.filter(function (r) { return !S.isProba(r); }), L = [];
    var today = S.dayKey(new Date(nowMs).toISOString());
    var ctx = { rounds: rounds, all: data.rounds, settings: data.settings, proba: opts && opts.proba, nowMs: nowMs, today: today, info: current(rounds, data.settings.stepOverride) };
    L.push('# 103 report (' + today + ')');
    [rSkills, rAbout, rOverview, rSteps, rCoach, rSessions, rRoundIndex, rOps, rFacts, rGrid, rFinance, rLinalg, rTaylor, rDecks, rLatest, rFatigue].forEach(function (fn) {
      var n = L.length;
      L.push('');
      fn(ctx, L);
      if (L.length === n + 1) L.pop();   // an empty section leaves no blank gap
    });
    return L.join('\n');
  }

  function rSkills(ctx, L) {
    var rs = ctx.all;
    L.push('## Skills');
    Skills.live().forEach(function (sk) {
      var r = Skills.readiness(rs, sk.id, ctx.today);
      L.push('- ' + sk.name + ': ' + (r.value === null ? 'not enough data (' + r.n + ' rounds)' : 'readiness ' + r.value + '/100') + (r.lastDay ? ', last ' + r.lastDay : ''));
    });
    var net = {};
    rs.forEach(function (x) {
      if (x.mode !== 'INTERVIEW') return;
      var t = S.tally(x, x.settings.negMark); if (!t) return;
      var m = S.effMode(x), a = net[m] || (net[m] = { rounds: 0, right: 0, wrong: 0, skipped: 0, should: 0 });
      a.rounds++; a.right += t.right; a.wrong += t.wrong; a.skipped += t.skipped; a.should += S.shouldSkip(x.questions).length;
    });
    Object.keys(net).forEach(function (m) {
      var a = net[m];
      L.push('- ' + modeLabel(m) + ': ' + a.rounds + ' rounds, accuracy ' + (a.right + a.wrong ? Math.round(a.right / (a.right + a.wrong) * 100) + '%' : '-') +
        ', ' + a.skipped + ' skipped, ' + a.should + ' wrong answers that should have been skipped');
    });
    var days = {};
    rs.forEach(function (x) { if (x.today) days[S.dayKey(x.startedAt)] = x.today.budget; });
    var by = {};
    Object.keys(days).forEach(function (d) { by[days[d]] = (by[days[d]] || 0) + 1; });
    L.push('- Today sessions by length: ' + (Object.keys(by).length ? Object.keys(by).map(function (b) { return b + ' min ×' + by[b]; }).join(', ') : 'none yet'));
  }

  /*
   * Road to 60 (js/coach.js): benchmark sessions, estimate, milestones and gate, categories with lost time and a trend
   * (median in the last 3 days vs the 3 before), focus history, mastered categories, time of day, warm-up curve.
   */
  function rCoach(ctx, L) {
    var rs = ctx.rounds, all = CO.sessions(rs);
    L.push('## Coach (Road to 60)');
    var prog = CO.progress(rs), done = prog.sessions;
    L.push('Benchmark (Zetamac 120 s, block 6), last 10 sessions:' + (done.length ? '' : ' none yet'));
    done.slice(-10).forEach(function (s) {
      L.push('  S' + s.n + ' ' + s.day + (s.test ? ' test' : '') + ': ' + s.bench.join(', ') + '  avg ' + f1(s.avg));
    });
    var st = CO.categoryStats(rs), est = CO.estimate(st);
    var reached = prog.milestones.filter(function (m) { return m.day; }).map(function (m) { return m.m; });
    L.push('Coach estimate (120 s, from category medians) ' + (est.shown ? est.score : 'not shown yet (under half of Normal measured)') + '. Milestones reached: ' + (reached.length ? reached.join(', ') : 'none') +
      (prog.next ? ' (next ' + prog.next.m + ', ' + prog.towards + '/2 in a row)' : '') + '. Gate 60: ' + prog.gateRun + '/3' + (prog.gatePassed ? ', passed ' + prog.gatePassed : '') + '.');
    L.push('Families (lost ms a question, points): ' + CO.families(est, CO.mastered(rs)).map(function (f) {
      return f.name + ' ' + Math.round(f.lostMs) + ' ms (' + f1(f.points) + ')';
    }).join(', ') + '.');
    var acc = CO.accuracy(rs, {}, est), ast = CO.accuracyState(rs);
    L.push('Accuracy (per category, lost to wrong attempts): ' + Math.round(acc.lostMs) + ' ms a question (' + f1(acc.points) + ' points)' +
      (acc.rate !== null ? '; overall ' + pct(acc.rate) + ' wrong, ' + sec(acc.medWrong) + ' vs ' + sec(acc.medClean) + ' clean' : '') +
      '; ' + (ast.inPool ? 'in the focus pool' : 'mastered since ' + ast.since) +
      (ast.rates.length ? '; wrong-attempt rate by session: ' + ast.rates.slice(-10).map(function (x) { return x.day + ' ' + pct(x.rate); }).join(', ') : '') + '.');
    // trend: the 3 days before the current window
    var days = S.sessionDays(rs.filter(CO.isNormal)), cut = days.length > 3 ? days[days.length - 3] : null;
    var prev = cut ? CO.categoryStats(rs, { before: cut }) : {};
    L.push('Categories (key | n | median | target | wrong | lost points | trend; * = under ' + CO.MIN_N + ' answers, target used):');
    var unseen = est.lost.filter(function (r) { return !r.n; }).map(function (r) { return r.key; }).sort();
    est.lost.filter(function (r) { return r.n; }).forEach(function (r) {
      var p = prev[r.key], tr = p && p.median && r.median ? (r.median < p.median * 0.95 ? 'faster' : r.median > p.median * 1.05 ? 'slower' : 'flat') : '–';
      L.push('  ' + r.key + (r.flagged ? '*' : '') + ' | ' + r.n + ' | ' + sec(r.median) + ' | ' + sec(r.target) + ' | ' + pct(r.wrong) + ' | ' +
        (r.lostMs > 0 ? f1(r.points) : '0') + ' | ' + tr);
    });
    if (unseen.length) L.push('  no answers yet: ' + unseen.join(', '));
    var hist = all.slice(-10).map(function (s) {
      var f = [3, 4].map(function (b) { var r = (s.byBlock[b] || [])[0]; return r ? S.effMode(r).replace(/^R60-/, '') : null; }).filter(Boolean);
      return s.day + ': ' + (s.test ? 'test day' : f.length ? f.join(' + ') : 'no drills yet');
    });
    L.push('Focus history: ' + (hist.length ? hist.join('; ') : 'none yet'));
    var m = CO.mastered(rs);
    L.push('Mastered: ' + (Object.keys(m).length ? Object.keys(m).map(function (k) { return k + ' (' + m[k] + ')'; }).join(', ') : 'none yet'));
    L.push('Benchmark by time of day: ' + CO.benchByTime(rs).map(function (x) { return x.tod + ' ' + (x.n ? f1(x.avg) + ' (n' + x.n + ')' : '–'); }).join(', '));
    var curve = CO.warmupCurve(rs);
    L.push('Warm-up curve (Zetamac 60 s by round of the day, 2+ days each): ' + (curve.length ? curve.map(function (x) { return 'R' + x.label + ' ' + f1(x.avg) + ' (' + x.days + 'd)'; }).join(', ') : 'none yet'));
  }

  // Finance tab: accuracy per category and the weakest templates (template ids, reproducible with a seed).
  function rFinance(ctx, L) {
    var fs = S.financeStats(ctx.rounds);
    if (!fs.n) return;
    L.push('## Finance tab');
    L.push('Right = right on the first try (skips count as wrong). Times are medians. Sprints: score = questions answered right in the time.');
    var sp = fs.sprints.slice(-10);
    if (sp.length) L.push('Last sprints: ' + sp.map(function (x) { return x.score + ' (' + x.duration + ' s, ' + S.dayKey(x.startedAt) + ')'; }).join(', '));
    L.push('Overall: ' + fs.n + ' answered, ' + pct(fs.acc) + ' right.');
    L.push('Per category: ' + Object.keys(fs.cat).sort().map(function (c) { var e = fs.cat[c]; return c + ' ' + pct(e.acc) + ' of ' + e.n + ', ' + sec(e.med) + ' s'; }).join('; '));
    var TG = AT.FinanceTags || (node ? require('./finance-tags.js') : null);
    function tagList(tags) { return TG.top(tags, 3).map(function (x) { return x.tag + ' ' + x.n; }).join(', ') || 'none'; }
    L.push('Targets: every question type has a target time (5 to 60 s). "Within target" = share of answers at or under it. Mistake tags are detected from the typed answer (UNIT, RATIO_INVERTED, FX_DIRECTION, WRONG_FORMULA, SIGN, ARITHMETIC, TIMEOUT) or set by the person.');
    L.push('Overall: ' + (fs.timed ? pct(1 - fs.over / fs.timed) + ' within target. ' : '') + 'Top mistakes: ' + tagList(fs.tags) + '.');
    L.push('Per topic (weakest first), accuracy, median time vs target, within target, mistake tags:');
    Object.keys(fs.cat).sort(function (a, b) { return fs.cat[a].acc - fs.cat[b].acc || fs.cat[b].over - fs.cat[a].over || (a < b ? -1 : 1); }).forEach(function (c) {
      var e = fs.cat[c];
      L.push('- ' + c + ': ' + pct(e.acc) + ' of ' + e.n + ', median ' + sec(e.med) + ' s' + (e.target ? ' vs target ' + sec(e.target) + ' s' : '') +
        (e.timed ? ', ' + pct(1 - e.over) + ' within target' : '') + ', tags: ' + tagList(e.tags));
    });
    var weak = Object.keys(fs.tpl).filter(function (k) { return fs.tpl[k].n >= 2 && fs.tpl[k].acc < 1; })
      .sort(function (a, b) { return fs.tpl[a].acc - fs.tpl[b].acc || fs.tpl[b].n - fs.tpl[a].n; }).slice(0, 8);
    if (weak.length) L.push('Weakest templates: ' + weak.map(function (k) { var e = fs.tpl[k]; return k + ' ' + pct(e.acc) + ' of ' + e.n; }).join('; '));
  }

  // Learn › Matrix reflexes: accuracy and average time per drill, best score per length.
  function rLinalg(ctx, L) {
    var LA = AT.Linalg || (node ? require('./linalg.js') : null), st = LA.stats(ctx.rounds);
    if (!st.n) return;
    L.push('## Linear algebra drills (Learn › Matrix reflexes)');
    L.push('Timed sprints over the drills switched on; right = the typed answer was right (a skip is apart). Times are averages. Best score: ' + [60, 120].filter(function (d) { return st.best[d] !== undefined; }).map(function (d) { return d + ' s ' + st.best[d]; }).join(', ') + '.');
    L.push('Overall: ' + st.n + ' answered, ' + pct(st.right / st.n) + ' right.');
    LA.DRILLS.forEach(function (d) { var e = st.drill[d[0]]; if (e.n) L.push('- ' + d[1] + ': ' + pct(e.acc) + ' of ' + e.n + ', ' + sec(e.avg) + ' s on average' + (e.skipped ? ', ' + e.skipped + ' skipped' : '')); });
  }

  // Learn decks: one section per deck with answers, Probability first and exactly as before ("## Probability (midterm
  // prep)"), the others "## <title> (Learn deck)". decks.js writes the lines. Nothing when no card was ever answered.
  function rDecks(ctx, L) {
    if (node) require('./proba.js');   // makes sure Probability is registered
    var Dk = AT.Decks || (node ? require('./decks.js') : null);
    if (!Dk) return;
    var first = true;
    Dk.list().forEach(function (deck) {
      var D = Dk.api(deck), b = deck.id === 'proba' && ctx.proba ? ctx.proba : D.bank();
      var lines = D.report(b.cards, b.meta, Dk.getSettings({ settings: ctx.settings }, deck), ctx.all, S.dayKey);
      if (!lines.length) return;
      if (!first) L.push('');
      first = false;
      lines.forEach(function (x) { L.push(x); });
    });
  }

  // Learn › Taylor expansions: mastered and weak per tier, accuracy per question type, sprint scores per day.
  function rTaylor(ctx, L) {
    var TY = AT.Taylor || (node ? require('./taylor.js') : null), all = TY.answers(ctx.rounds, false);
    if (!all.length) return;
    var states = TY.states(ctx.rounds, S.factStats(ctx.rounds, ctx.nowMs), S.dayKey);
    L.push('## Taylor expansions (Learn)');
    L.push('Mastered = the last 3 days with answers on it (Learn and Sprint) all right, no hint, median under 6 s. Weak = the fact engine (key ty-<expansion>); a hinted answer never counts as good.');
    TY.TIERS.forEach(function (t) {
      var es = TY.LIB.filter(function (e) { return e.tier === t.n; }), list = function (s) {
        return es.filter(function (e) { return states[e.key] === s; }).map(function (e) { return e.key; });
      };
      var m = list('mastered'), w = list('weak'), seen = es.filter(function (e) { return states[e.key] !== 'unseen'; }).length;
      L.push('  ' + t.name + ': ' + seen + ' of ' + es.length + ' seen; mastered ' + (m.length ? m.join(', ') : 'none') + '; weak ' + (w.length ? w.join(', ') : 'none') + '.');
    });
    var byType = {};
    all.forEach(function (a) { var b = byType[a.q.type] = byType[a.q.type] || { n: 0, r: 0 }; b.n++; if (a.q.correct) b.r++; });
    L.push('Accuracy per question type: ' + Object.keys(byType).map(function (k) { return k + ' ' + pct(byType[k].r / byType[k].n) + ' of ' + byType[k].n; }).join(', ') + '.');
    var sprints = ctx.rounds.filter(function (r) { return TY.isTaylor(r) && /sprint/.test(r.settings.lesson); });
    if (sprints.length) L.push('Sprints: ' + sprints.slice(-15).map(function (r) { return S.dayKey(r.startedAt) + ' ' + r.settings.duration + ' s: ' + r.score; }).join(', ') + '.');
  }

  function rAbout(ctx, L) {
    L.push('## About this data');
    L.push('Mental-math trainer for Zetamac-style quant interview tests. Score = correct answers in the time limit.');
    L.push('Modes: Tables (× ÷ 2–12, 60 s), Weighted tables (same, slow facts come up more), ' +
      STEPS.map(function (s) { return 'Step ' + s.n + ' ' + s.name + ' (' + s.desc + ')'; }).join(', ') +
      ', Drill (replayed slow questions and mistakes), Custom, Interview sim (Optiver-style: harder mixed questions, wrong answers penalised); ' +
      'outside the steps: Squares, Percentages and fractions, Mixed tricks, Combinatorics, Learn (one trick per lesson), Matrices (2 × 2 products), ' +
      'Finance (sprints and practice), Road to 60 drills (one category, 60 s).');
    L.push('A day runs from 05:00 to 05:00 local (a round at 00:30 counts for the evening before), with any round. Day numbers count those days; ' +
      'trends are per practice day (a regression on the day number, needing 4 practice days within the last 14).');
    L.push('Steps: a day qualifies with >= ' + MIN_ROUNDS + ' rounds of the step mode; the step is done after ' +
      IN_A_ROW + ' qualifying days in a row with average >= threshold.');
    L.push('Benchmark = the Road to 60 benchmark: block 6 (Zetamac 120 s) of complete coach sessions. Other Zetamac 120 s rounds count in the mode\'s own averages, not in it.');
    L.push('Wrong attempt = a wrong full answer typed before the right one (or a wrong or skipped final answer where those exist). ' +
      'Accuracy = 1 − share of answered questions with a wrong attempt. Time figures are medians.');
    L.push('Freeze = in a round, an answer over 3x the round median and over 1.5 s (+ − × ÷ answers over 8 s are also listed with their method). ' +
      'Stall = an answer over 3x my median for that operation (all history) and over 1.5 s. Above target = a Road to 60 category median over its target time.');
    L.push('Facts: weak = slow vs my own median for that operation (slowness >= 1.5, often wrong counts more) or a stall in the last 2 days; ' +
      'improving = a good day since; mastered = 3 good days in a row. Attempts older than 21 days weigh half.');
    L.push('Times are in seconds. * = round entered from zetamac.com (no per-question data).');
  }

  function rOverview(ctx, L) {
    var rs = ctx.rounds, days = S.sessionDays(rs), qs = 0, ext = 0;
    rs.forEach(function (r) {
      qs += (r.questions || []).filter(function (q) { return !q.unanswered; }).length;
      if (r.mode === 'EXTERNAL') ext++;
    });
    L.push('## Overview');
    if (!rs.length) { L.push('none yet'); return; }
    L.push('Rounds: ' + rs.length + ' (' + ext + ' from zetamac.com). Days played: ' + days.length +
      ' (' + days[0] + ' to ' + days[days.length - 1] + '). Questions answered: ' + qs + '.');
    var rec = recommend(rs, ctx.info, ctx.today);
    L.push('Today is day ' + S.sessionNumber(rs, ctx.today) + '. Recommended: ' +
      (rec.warmup ? 'warm up with ' + modeLabel(rec.warmMode) + ', then ' : '') + modeLabel(rec.mode) + '.');
  }

  // The report's projection line (S.trend with a threshold: per practice day, last 14 practice days).
  function projectionText(t) {
    var p = t.projection;
    if (!p) return '–';
    if (p.state === 'reached') return 'Reached';
    if (p.state === 'plateau') return 'Plateau — no projection';
    return 'About ' + (p.low === p.high ? p.low : p.low + '–' + p.high) + ' practice days at the current pace';
  }

  function rSteps(ctx, L) {
    L.push('## Steps');
    var latest = S.sessionDays(ctx.rounds).length;
    ctx.info.all.forEach(function (p) {
      var st = p.step, ss = S.sessionsForMode(ctx.rounds, st.mode), tr = S.trend(ss, st.threshold, latest);
      var line = 'Step ' + st.n + ' ' + st.name + (p === ctx.info.current ? ' (current' + (ctx.info.overridden ? ', set manually' : '') + ')' : '') +
        ': ' + st.desc + ', threshold ' + st.threshold + '. ';
      line += p.completed ? 'Done on day ' + p.completedAt + '. ' : 'Streak ' + boxes(p.streak) + ' ' + p.streak + ' of ' + IN_A_ROW + '. ';
      line += 'Qualifying days ' + p.qualifying.length + ', all days ' + ss.length + '.';
      if (ss.length) {
        line += tr.ok ? ' Trend ' + (tr.slope >= 0 ? '+' : '') + tr.slope.toFixed(2) + ' per practice day (± ' + tr.se.toFixed(2) + ', days ' + tr.first + '–' + tr.last +
          ', ' + tr.n + ' days played); to threshold: ' + projectionText(tr).toLowerCase() + '.' : ' Trend: not enough data yet (needs 4 practice days within the last 14, spanning 7).';
      }
      L.push(line);
    });
    if (ctx.info.allDone) L.push('All steps complete.');
  }

  function rSessions(ctx, L) {
    L.push('## Every day per mode (last 30 each)');
    var any = false;
    reportModes(ctx.rounds).forEach(function (m) {
      var ss = S.sessionsForMode(ctx.rounds, m);
      if (!ss.length) return;
      any = true;
      L.push(modeLabel(m) + ' (' + ss.length + (ss.length === 1 ? ' day' : ' days') + '):');
      ss.slice(-30).forEach(function (s) {
        var st = s.stats;
        L.push('  S' + s.number + ' ' + s.day + '  avg ' + f1(st.avg) + '  best ' + st.best + '  worst ' + st.worst + '  sd ' + f1(st.sd) +
          '  [' + s.rounds.map(function (r) { return r.score + (r.mode === 'EXTERNAL' ? '*' : ''); }).join(',') + ']');
      });
    });
    if (!any) L.push('none yet');
  }

  function rRoundIndex(ctx, L) {
    L.push('## Average score by round number within a day (rounds 12 and later as 12+; only round numbers played on 2+ days)');
    var any = false;
    reportModes(ctx.rounds).forEach(function (m) {
      var b = S.roundIndexAverages(ctx.rounds, m);
      if (b.length < 2) return;
      any = true;
      L.push('  ' + modeLabel(m) + ': ' + b.map(function (x) { return 'R' + x.label + ' ' + f1(x.avg) + ' (n' + x.n + ', ' + x.days + 'd)'; }).join(', '));
    });
    if (!any) L.push('none yet');
  }

  function rOps(ctx, L) {
    L.push('## Speed and accuracy per operation');
    var t = S.timeByOp(ctx.rounds), nums = {};
    ['add', 'sub', 'mul', 'div'].forEach(function (op) { t[op].forEach(function (x) { nums[x.number] = 1; }); });
    var sess = Object.keys(nums).map(Number).sort(function (a, b) { return a - b; }).slice(-10);
    if (!sess.length) L.push('Median answer time: none yet');
    else {
      L.push('Median answer time (s) per day, last 10 days with question data:');
      ['add', 'sub', 'mul', 'div'].forEach(function (op) {
        if (!t[op].length) return;
        L.push('  ' + OP_SYM[op] + ': ' + sess.map(function (n) {
          var x = t[op].filter(function (y) { return y.number === n; })[0];
          return 'S' + n + ' ' + (x ? sec(x.ms) : '–');
        }).join(', '));
      });
    }
    var days = S.sessionDays(ctx.rounds).slice(-5);
    var recent = ctx.rounds.filter(function (r) { return days.indexOf(S.dayKey(r.startedAt)) >= 0; });
    function rate(rs) {
      var wr = S.wrongRateByOp(rs), ks = Object.keys(wr);
      return ks.length ? ks.map(function (op) { return OP_SYM[op] + ' ' + pct(wr[op].rate) + ' of ' + wr[op].n; }).join(', ') : 'no per-question data';
    }
    L.push('Questions with a wrong attempt, last 5 days: ' + rate(recent));
    L.push('Questions with a wrong attempt, all time: ' + rate(ctx.rounds));
  }

  function rFacts(ctx, L) {
    var stats = S.factStats(ctx.rounds, ctx.nowMs), count = { weak: 0, improving: 0, mastered: 0, ok: 0 };
    stats.forEach(function (f) { count[f.status]++; });
    L.push('## Facts');
    L.push('Tracked: ' + stats.length + '. Weak ' + count.weak + ', improving ' + count.improving + ', mastered ' + count.mastered + ', fine ' + count.ok + '.');
    var targets = S.drillTargets(stats).slice(0, 25);
    L.push('Top drill targets (attempts | median s | last 5 times s | wrong | trend | status):');
    if (!targets.length) L.push('  none yet');
    targets.forEach(function (f) {
      L.push('  ' + G.keyLabel(f.key) + ' | ' + f.attempts + ' | ' + sec(f.medianTime) + ' | ' + f.last5.map(sec).join(' ') +
        ' | ' + pct(f.wrongRate) + ' | ' + (f.trend || 'too few') + ' | ' + f.status);
    });
    var mastered = stats.filter(function (f) { return f.status === 'mastered'; })
      .sort(function (a, b) { return a.lastSeen < b.lastSeen ? 1 : -1; }).slice(0, 15);
    L.push('Recently mastered: ' + (mastered.length ? mastered.map(function (f) { return G.keyLabel(f.key); }).join('; ') : 'none yet'));
  }

  function rGrid(ctx, L) {
    var cells = S.tableCells(ctx.rounds, ctx.nowMs);
    function slowest(op, name) {
      return Object.keys(cells[op]).sort(function (a, b) { return cells[op][b].medianTime - cells[op][a].medianTime; }).slice(0, 12).map(function (k) {
        var c = cells[op][k];
        return name(k) + ' ' + sec(c.medianTime) + ' s' + (c.wrongRate ? ' ' + pct(c.wrongRate) + ' wrong' : '') + ' (n' + c.attempts + ')';
      });
    }
    var mul = slowest('mul', function (k) { return k.replace('x', '×'); });
    var div = slowest('div', function (k) { var p = k.split('/'); return p[0] * p[1] + '÷' + p[0]; });
    L.push('## Tables grid 2–12');
    L.push('Seen: ' + Object.keys(cells.mul).length + ' of 66 multiplication cells, ' + Object.keys(cells.div).length + ' of 121 division cells.');
    L.push('Slowest ×: ' + (mul.length ? mul.join(', ') : 'none yet'));
    L.push('Slowest ÷: ' + (div.length ? div.join(', ') : 'none yet'));
  }

  function rLatest(ctx, L) {
    var days = S.sessionDays(ctx.rounds);
    L.push('## Latest day in detail');
    if (!days.length) { L.push('none yet'); return; }
    var rep = S.sessionReport(ctx.rounds, days[days.length - 1]);
    L.push('Day ' + rep.number + ' (' + rep.day + '): ' + rep.rounds + ' rounds, ' + rep.questions + ' questions. Median answer ' +
      sec(rep.median) + ' s (usual ' + sec(rep.usualMedian) + '). Wrong ' + pct(rep.wrong) + ' (usual ' + pct(rep.usualWrong) + ').');
    rep.scores.forEach(function (s) {
      L.push('  ' + modeLabel(s.mode) + ': [' + s.scores.join(',') + '] avg ' + f1(s.stats.avg) + ', previous 7 days avg ' + f1(s.prevAvg) +
        (s.threshold ? ', threshold ' + s.threshold : '') + (s.fatigue ? ', fatigue detected' : '') + '.');
    });
    rep.pace.forEach(function (p) {
      L.push('  Pace ' + modeLabel(p.mode) + ' by thirds of the clock: ' + p.thirds.map(function (t, i) {
        return (i + 1) + ': ' + f1(t.answers) + ' answers, median ' + sec(t.median) + ' s';
      }).join('; ') + (p.change !== null ? ' (last vs first third ' + (p.change >= 0 ? '+' : '') + Math.round(p.change * 100) + '%)' : '') + '.');
    });
    rep.ops.forEach(function (o) {
      L.push('  ' + OP_SYM[o.op] + ' today: ' + o.n + ' q, median ' + sec(o.median) + ' s, wrong ' + pct(o.wrong) +
        '; before: ' + o.usualN + ' q, median ' + sec(o.usualMedian) + ' s, wrong ' + pct(o.usualWrong) + '.');
    });
    if (rep.mistakes.length) L.push('  Mistakes and freezes:');
    rep.mistakes.slice(0, 10).forEach(function (e) {
      L.push('    ' + e.q.shown + ' = ' + (e.q.answerText || e.q.answer) + ': seen ' + e.seen + ', wrong ' + e.wrong +
        ', freezes ' + e.freezes + ', slowest ' + sec(e.slowest) + ' s. ' + e.advice);
    });
    function moved(xs) { return xs.map(function (x) { return x.label + ' ' + sec(x.before) + ' → ' + sec(x.today) + ' s'; }).join('; '); }
    if (rep.faster.length) L.push('  Faster than before: ' + moved(rep.faster));
    if (rep.slower.length) L.push('  Slower than before: ' + moved(rep.slower));
  }

  function rFatigue(ctx, L) {
    var notes = fatigueNotes(ctx.rounds, 1000);
    L.push('## Fatigue (last 3 rounds all >= 15% below the first 3)');
    if (!notes.length) L.push('none yet');
    notes.slice(-15).forEach(function (n) { L.push('  ' + n); });
  }

  // "Session 12, P2: last 3 rounds 14, 15, 14 vs first-3 avg 18.0" for the last `n` sessions.
  function fatigueNotes(rounds, n) {
    var days = S.sessionDays(rounds).slice(-n), notes = [];
    Object.keys(MODE_LABELS).forEach(function (m) {
      S.sessionsForMode(rounds, m).forEach(function (s) {
        if (days.indexOf(s.day) < 0) return;
        var f = S.fatigue(s.scores);
        if (f) notes.push('Day ' + s.number + ', ' + modeLabel(m) + ': last 3 rounds ' + f.last.join(', ') + ' vs first-3 avg ' + f1(f.base));
      });
    });
    return notes;
  }

  var api = {
    STEPS: STEPS, MODE_LABELS: MODE_LABELS, modeLabel: modeLabel, modeGroups: modeGroups, MAIN_MODES: MAIN_MODES, projectionText: projectionText, qualifying: qualifying, stepProgress: stepProgress,
    current: current, recommend: recommend, boxes: boxes, summary: summary, fatigueNotes: fatigueNotes, f1: f1
  };
  AT.Progression = api;
  if (node) module.exports = api;
})();
