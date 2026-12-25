/*
 * road-ui.js — Road to 60: the page, today’s session. Isolated on purpose: it is due to be demoted.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var esc = K.esc, $ = K.$, $$ = K.$$, save = K.save, todayKey = K.todayKey, sec = K.sec, f1 = K.f1, label = K.label, seed = K.seed, plural = K.plural, section = K.section, stats = K.stats, facts = K.facts, keys = K.keys, go = K.go, ROAD_DRILLS = K.ROAD_DRILLS, pct = K.pct;
  function launchZetamac() { return K.launchZetamac.apply(null, arguments); }
  function showEnd() { return K.showEnd.apply(null, arguments); }
  function baseOpts() { return K.baseOpts.apply(null, arguments); }
  function playWeightedTables() { return K.playWeightedTables.apply(null, arguments); }
  function roundChart() { return K.roundChart.apply(null, arguments); }

  // ---------- Road to 60: drills and today's session ----------

  // A Road to 60 drill (60 s, auto-accept). The method shows after 5 s unless hints are off in Settings.
  // mult: n is one multiplier or a list ([12, 8, 6]). acc: the accuracy round, Normal 60 s where a wrong digit loses the
  // point and the question stays until it is right (no hints).
  function playDrill(drill, n, tag) {
    var s = { drill: drill, duration: 60 };
    if (drill === 'mult') s.n = n;
    var o = baseOpts('R60', s, function (round) { showEnd(round, tag ? playCoach : function () { playDrill(drill, n); }); }, tag);
    o.generator = G.makeDrillGenerator(drill, n, G.mulberry32(seed()));
    if (drill === 'acc') o.strict = true;
    else if (data.settings.coach.hints) o.hint = G.hint;
    Game.startZetamac(o);
  }

  // The next round of today's session, or the Road to 60 page once it is done.
  function playCoach() {
    var p = CO.plan(data.rounds, todayKey());
    if (p.done) { go('road'); return; }
    var b = p.next, tag = { block: b.block, test: p.test };
    if (b.drill) { playDrill(b.drill, b.n, tag); return; }
    if (b.mode === 'WTABLES') { playWeightedTables(tag); return; }
    var s = G.modeSettings(b.mode);
    launchZetamac(b.mode, s, function () { return G.makeGenerator(s, G.mulberry32(seed())); }, playCoach, tag);
  }

  // After a session round: what comes next, in one line.
  function coachNext(round) {
    var p = CO.plan(data.rounds, todayKey());
    if (p.done) return { label: 'Done for today', line: 'That was the last benchmark round. Today’s session is done: Enter shows the summary.' };
    var b = p.next, same = b.block === round.coach.block;
    return {
      label: 'Next round',
      line: (same ? 'Next: ' : 'Block done. Next: ') + CO.blockLabel(b) + ', round ' + (b.done + 1) + ' of ' + b.rounds + '.'
    };
  }

  // ---------- Road to 60 ----------

  var TOD_NAMES = { morning: 'Morning (5–12)', afternoon: 'Afternoon (12–18)', evening: 'Evening (18–23)', late: 'Late (after 23)' };

  function famName(id) { return (CO.FAMILIES.filter(function (f) { return f.id === id; })[0] || { name: id }).name; }

  // The × ÷ drill to suggest: the multiplier losing the most time, else 7.
  function worstN(est) {
    var r = est.lost.filter(function (x) { return /-big-/.test(x.key) && x.lostMs > 0; })[0];
    return r ? +r.key.split('-')[2] : 7;
  }

  // Road to 60's categories (median vs target, cost in points), shared with the Stats detail of the Normal-format modes.
  function categoriesTable(est, mastered, testId) {
    var all = est.lost.slice().sort(function (a, b) { return b.lostMs - a.lostMs || b.freq - a.freq; });
    return '<p class="sec-intro">Median over your last 3 days of Foundations, Zetamac 60 s and 120 s (more days when a category has under ' + CO.MIN_N + ' answers). ' +
      'Share is how often Normal asks it. Above target costs points.</p><div class="tbl-scroll"><table class="compact" data-testid="' + testId + '"><tr><th scope="col">Category</th><th scope="col" class="n">Share</th>' +
      '<th scope="col" class="n">Answers</th><th scope="col" class="n">Median</th><th scope="col" class="n">Target</th><th scope="col" class="n">Wrong attempts</th><th scope="col" class="n">Costs</th><th scope="col">Note</th></tr>' +
      all.map(function (r) {
        return '<tr><td>' + esc(CO.catName(r.key)) + '</td><td class="n">' + (r.freq * 100).toFixed(1) + '%</td><td class="n">' + r.n + '</td><td class="n">' + (r.median ? sec(r.median) : '–') +
          '</td><td class="n">' + sec(r.target) + '</td><td class="n">' + pct(r.wrong) + '</td><td class="n">' + (r.lostMs > 0 ? '~' + f1(r.points) : '') + '</td><td class="mid">' +
          (r.flagged ? 'Not enough data: target used' : mastered[r.key] ? 'Mastered' : '') + '</td></tr>';
      }).join('') + '</table></div>';
  }

  function roadSummary(rounds, today, snap) {
    var p = snap.plan, prog = snap.prog;
    var sess = CO.sessions(rounds), s = sess.filter(function (x) { return x.day === today; })[0];
    if (!s) return '';
    var before = sess.filter(function (x) { return x.day < today && x.complete; }).slice(-3).map(function (x) { return x.avg; });
    var est = snap.est, was = snap.stBefore;
    var todays = rounds.filter(function (r) { return S.dayKey(r.startedAt) === today; });
    var nowSt = CO.categoryStats(todays);
    var rows = p.blocks.filter(function (b) { return b.block === 3 || b.block === 4; }).map(function (b) {
      if (b.drill === 'acc') {
        var a0 = CO.accuracy(rounds, { before: today }), a1 = CO.accuracy(todays);
        return ['Accuracy (wrong-attempt rate)', (a0.rate !== null ? pct(a0.rate) : '–') + ' → ' + (a1.rate !== null ? pct(a1.rate) + ' today (' + plural(a1.n, 'answer') + ')' : 'no answers today')];
      }
      var keys = b.keys || [b.key];
      var name = b.keys ? famName(b.family) : CO.catName(b.key);
      return [name + ' (' + G.drillLabel(b.drill, b.n) + ')', keys.map(function (k) {
        var bef = was[k], now = nowSt[k];
        return (b.keys ? k.replace(/^(mul|div)-big-/, function (_, op) { return op === 'mul' ? '×' : '÷'; }) + ' ' : '') +
          (bef && bef.median ? sec(bef.median) : '–') + ' → ' + (now && now.median ? sec(now.median) + (b.keys ? '' : ' today (' + plural(now.n, 'answer') + ')') : (b.keys ? '–' : 'no answers today'));
      }).join(', ')];
    });
    var pairs = [
      ['Benchmark today', s.bench.length ? s.bench.join(', ') + (s.avg !== null ? ', average ' + f1(s.avg) : '') : '–'],
      ['Last 3 sessions', before.length ? 'average ' + f1(S.mean(before)) : 'first session'],
      ['Estimated score', (est.shown ? String(est.score) : '–') + (s.avg !== null ? ' (real ' + f1(s.avg) + ')' : '')]
    ].concat(rows).concat([[
      'Next milestone', prog.next ? prog.next.m + ': ' + prog.towards + ' of 2 sessions in a row' : prog.gatePassed ? 'All reached, 60 passed' : 'All reached; the gate needs 3 sessions in a row at 60'
    ]]);
    return section('Today’s summary', facts(pairs), null, 'road-summary');
  }

  function renderRoad() {
    var rounds = data.rounds, today = todayKey(), cs = data.settings.coach;
    var snap = CO.snapshot(rounds, today), p = snap.plan, prog = snap.prog, est = snap.est;
    var h = [];

    // One-time messages: mastered categories and the 60 gate.
    var notes = [], mastered = snap.master;
    Object.keys(mastered).forEach(function (k) {
      if (cs.announced.indexOf('mastered:' + k) >= 0) return;
      notes.push('<p class="notice strong">Mastered: ' + esc(CO.catName(k)) + '. At its target 3 sessions in a row, so it leaves the focus pool.</p>');
      cs.announced.push('mastered:' + k);
    });
    var accState = snap.accState;
    accState.out.forEach(function (day) {
      if (cs.announced.indexOf('mastered:accuracy:' + day) >= 0) return;
      notes.push('<p class="notice strong" data-testid="road-accuracy-mastered">Mastered: accuracy. Under 8% wrong attempts 3 sessions in a row, so it leaves the focus pool. It comes back above 12%.</p>');
      cs.announced.push('mastered:accuracy:' + day);
    });
    if (prog.gatePassed && cs.announced.indexOf('gate60') < 0) {
      notes.push('<p class="notice strong" data-testid="road-gate-message">60 reached. Next: squares to 25, fractions, percentages, Optiver-style.</p>');
      cs.announced.push('gate60');
    }
    if (notes.length) save();

    // Hero: today's plan and the one button.
    var start = p.done ? 'Extra Zetamac 120 s (does not count)' : (p.started ? 'Continue today’s session' : 'Start today’s session');
    h.push('<section class="hero" aria-labelledby="road-title">' +
      '<p class="hero-why">Road to 60, session ' + p.n + (p.test ? '. Test day: no drills, 4 benchmark rounds' : '') + '</p>' +
      '<h1 class="hero-mode" id="road-title" data-testid="road-title">' + (p.done ? 'Done for today' : 'Today’s session') + '</h1>' +
      '<ol class="road-plan" data-testid="road-plan">' + p.blocks.map(function (b) {
        var full = b.done >= b.rounds, cur = p.next === b;
        return '<li class="' + (full ? 'done' : cur ? 'cur' : '') + '" data-block="' + b.block + '"><span class="tick" aria-hidden="true">' + (full ? '■' : cur ? '▶' : '□') + '</span>' +
          '<span class="nm">' + esc(CO.blockLabel(b)) + '</span><span class="ds num">' + Math.min(b.done, b.rounds) + ' / ' + b.rounds + '</span></li>';
      }).join('') + '</ol>' +
      (p.done ? '<p class="hero-note">Extra rounds are saved as extra: they never count for benchmarks or milestones.</p>' : '') +
      '<button type="button" class="' + (p.done ? '' : 'primary ') + 'hero-start" id="road-start" data-testid="road-start">' + esc(start) + ' <kbd>Enter</kbd></button>' +
      '</section>');
    if (notes.length) h.push('<div class="notices">' + notes.join('') + '</div>');
    if (p.done) h.push(roadSummary(rounds, today, snap));

    // No rounds yet: what this is and how a day works, instead of an empty gap and milestones.
    var fresh = !rounds.length;
    if (fresh) h.push(section('How it works', '<div data-testid="road-intro">' +
      '<p>Mental arithmetic for quant interviews. The benchmark is Zetamac Normal over 120 seconds: + − × ÷ as fast as you can. ' +
      '60 or more is a strong score.</p>' +
      '<p>Each day, press Enter for today’s session: a warm-up, two focus drills, Zetamac 60 s rounds and two benchmark rounds, about 20 minutes. ' +
      'Answers go in as soon as they are right, no Enter. Every answer is timed, and from your times the coach picks what to drill next.</p>' +
      '<p>Want a single round instead? Every mode is in <a href="#train/arith">Arithmetic</a>.</p></div>'));

    // Gap to 60.
    var done = prog.sessions, real = done.slice(-3).map(function (s) { return s.avg; });
    var firstCoach = CO.sessions(rounds)[0];
    var pre = S.sessionsForMode(rounds.filter(function (r) { return !firstCoach || S.dayKey(r.startedAt) < firstCoach.day; }), 'NORMAL120').slice(-3);
    var top = est.lost.filter(function (r) { return r.lostMs > 0; }).slice(0, 5);
    var fams = snap.fams, acc = snap.acc, focusOf = {};
    p.blocks.forEach(function (b) { if (b.family) focusOf[b.family] = b.name; });
    function cost(ms, pts, fam) {
      return Math.round(ms) + ' ms a question' + (ms > 0 ? ', costs ~' + Math.max(1, Math.round(pts)) + ' ' + (Math.round(pts) > 1 ? 'points' : 'point') : '') +
        (focusOf[fam] ? ' (' + focusOf[fam] + ')' : '');
    }
    var famList = '<p class="sec-intro">Time lost per question, by family. The focus drills go to the two costliest.</p>' +
      '<ol class="road-gap" data-testid="road-families">' + fams.map(function (f) {
        return '<li><span class="f">' + esc(f.name) + '</span><span class="m">' + cost(f.lostMs, f.points, f.id) + '</span></li>';
      }).join('') + '</ol>' +
      '<ol class="road-gap" data-testid="road-accuracy"><li><span class="f">Accuracy</span><span class="m">' +
      (accState.inPool ? cost(acc.lostMs, acc.points, 'accuracy') : 'Mastered: under 8% for 3 sessions in a row; comes back above 12%') + '</span>' +
      (acc.rate !== null ? '<span class="note">' + pct(acc.rate) + ' of answers have a wrong attempt (' + sec(acc.medWrong) + ' vs ' + sec(acc.medClean) + ' clean)' +
        (acc.cats.length ? '' : '. Not enough wrong and clean answers per category yet') + '.</span>' : '') + '</li></ol>';
    if (!fresh) h.push(section('Gap to 60', stats([
      { label: 'Estimated score', value: est.shown ? String(est.score) : '–', note: est.shown ? 'From your median per category' : 'Play a few Zetamac 60 s rounds to get one', key: 'road-estimate' },
      { label: 'Benchmark', value: real.length ? f1(S.mean(real)) : '–', note: real.length ? 'Last ' + plural(real.length, 'session') : 'No session finished yet', key: 'road-benchmark' },
      { label: 'Before coach', value: pre.length ? f1(S.mean(pre.map(function (s) { return s.stats.avg; }))) : '–', note: 'Zetamac 120 s, last ' + plural(pre.length, 'day'), key: 'road-before' }
    ]) + famList + '<p class="sec-intro">Costliest categories.</p>' + (top.length ? '<ol class="road-gap" data-testid="road-gap">' + top.map(function (r) {
      return '<li><span class="f">' + esc(CO.catName(r.key)) + '</span><span class="m">' + sec(r.median) + ' vs ' + sec(r.target) + ' target → costs ~' + Math.max(1, Math.round(r.points)) + ' ' + (Math.round(r.points) > 1 ? 'points' : 'point') + '</span></li>';
    }).join('') + '</ol>' : '<p class="mid" data-testid="road-gap">' + (est.coverage > 0 ? 'Every category with enough data is at its target.' : 'Not enough data yet. Play a few Zetamac 60 s rounds and your biggest gaps show here.') + '</p>'), null, 'road-gap-sec'));

    // Milestones and the gate.
    if (!fresh) h.push(section('Milestones', '<p class="milestones" data-testid="road-milestones">' + prog.milestones.map(function (m) {
      return '<span class="' + (m.day ? 'on' : '') + '">' + (m.day ? '■ ' : '□ ') + m.m + '</span>';
    }).join(' ') + '</p>' +
      '<p class="small">A milestone counts when your benchmark average reaches it 2 sessions in a row. 60 is passed at 3 in a row: ' +
      '<span class="streak" aria-label="' + prog.gateRun + ' of 3">' + P.boxes(prog.gateRun) + '</span></p>'));

    // Drills.
    var n = cs.multN || worstN(est);
    h.push(section('Drills', '<p class="sec-intro">60 seconds each. ' + (cs.hints ? 'The method shows after 5 seconds.' : 'Method hints are off in Settings.') + '</p>' +
      '<ol class="modes">' + ROAD_DRILLS.map(function (d, i) {
        var pick = d === 'mult' ? ' <select id="mult-n" aria-label="Multiplier">' + [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (x) {
          return '<option value="' + x + '"' + (x === n ? ' selected' : '') + '>× ÷ ' + x + '</option>';
        }).join('') + '</select>' : '';
        return '<li class="road-drill"><button type="button" class="mode" data-drill="' + d + '" data-testid="road-drill-' + d + '"><span class="k">' + (i + 1) + '</span>' +
          '<span class="nm">' + esc(G.DRILLS[d].label) + '</span><span class="ds">' + esc(G.DRILLS[d].desc) + '</span><span class="tag"></span></button>' + pick + '</li>';
      }).join('') + '</ol>'));

    // Every category.
    if (est.coverage > 0) h.push(section('All categories', categoriesTable(est, mastered, 'road-categories')));

    // Time of day and the warm-up curve.
    var tod = CO.benchByTime(rounds);
    if (tod.some(function (x) { return x.n; })) h.push(section('Benchmark by time of day', '<table class="compact" data-testid="road-tod"><tr><th scope="col">Time</th><th scope="col" class="n">Rounds</th><th scope="col" class="n">Average</th></tr>' +
      tod.map(function (x) { return '<tr><td>' + TOD_NAMES[x.tod] + '</td><td class="n">' + x.n + '</td><td class="n">' + (x.n ? f1(x.avg) : '–') + '</td></tr>'; }).join('') + '</table>'));
    var curve = CO.warmupCurve(rounds);
    if (curve.length) h.push(section('Warm-up curve', curve.length ? '<p class="sec-intro">Average Zetamac 60 s score by round number within a day (round numbers played on 2 or more days). A flatter start means a shorter warm-up.</p>' +
      '<p class="chart-cap">Zetamac 60 s score by round of the day</p>' + roundChart(curve, 'Average Zetamac 60 s score by round of the day') :
      '<p class="mid">Play Zetamac 60 s rounds on 2 days to see it.</p>', null, 'road-warmup'));

    main.innerHTML = h.join('');

    function enter() {
      if (!p.done) { playCoach(); return; }
      var s = G.modeSettings('NORMAL120');
      launchZetamac('NORMAL120', s, function () { return G.makeGenerator(s, G.mulberry32(seed())); }, function () { go('road'); });
    }
    function drill(d) { if (d === 'mult') { cs.multN = +$('#mult-n').value; save(); } playDrill(d, d === 'mult' ? cs.multN : 0); }
    $('#road-start').addEventListener('click', enter);
    $$('[data-drill]').forEach(function (b) { b.addEventListener('click', function () { drill(b.getAttribute('data-drill')); }); });
    K.screenKeys = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { enter(); return true; }
      if (/^[1-6]$/.test(e.key)) { drill(ROAD_DRILLS[+e.key - 1]); return true; }
      return false;
    };
  }

  K.categoriesTable = categoriesTable;
  K.renderRoad = renderRoad;
  K.playDrill = playDrill;
  K.playCoach = playCoach;
  K.coachNext = coachNext;
  AT.UI.addScreen('road', renderRoad);
})();
