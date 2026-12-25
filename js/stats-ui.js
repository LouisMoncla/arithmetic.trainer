/*
 * stats-ui.js — Stats: overview, one mode, one day or round; the zetamac.com form; the round-of-the-day chart.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit, ui = K.ui;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var logModes = K.logModes, THRESHOLDS = K.THRESHOLDS, OP_SYM = K.OP_SYM, OP_NAME = K.OP_NAME, esc = K.esc, $ = K.$, $$ = K.$$, save = K.save, announce = K.announce, todayKey = K.todayKey, sec = K.sec, f1 = K.f1, signed = K.signed, label = K.label, plural = K.plural, fmtDay = K.fmtDay, pageHead = K.pageHead, section = K.section, stats = K.stats, facts = K.facts, go = K.go, setHash = K.setHash, pct = K.pct, dsec = K.dsec;
  function categoriesTable() { return K.categoriesTable.apply(null, arguments); }
  function endHead() { return K.endHead.apply(null, arguments); }
  function endBody() { return K.endBody.apply(null, arguments); }
  function interviewBody() { return K.interviewBody.apply(null, arguments); }

  // ---------- Stats: one mode at a time; a calendar of the days you played it and the chosen day beside it ----------

  // The mode you looked at last is a per-browser convenience, so it lives outside the saved data.
  var MODE_KEY = 'arithmeticTrainer.statsMode';
  function storedMode() { try { return localStorage.getItem(MODE_KEY); } catch (e) { return null; } }
  function storeMode(m) { try { localStorage.setItem(MODE_KEY, m); } catch (e) { /* not remembered; the default is used */ } }

  var monthFmt = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
  var wdFmt = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' });
  var longDayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(y, m0, d) { return y + '-' + pad2(m0 + 1) + '-' + pad2(d); }
  function dateOf(day) { var p = day.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function shiftMonth(month, by) { var p = month.split('-').map(Number), d = new Date(p[0], p[1] - 1 + by, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }

  // Three levels. #stats: the overview · #stats/mode/<MODE>[/<date>]: one mode · #stats/day/<date>: one day ·
  // #stats/round/<id>: one round · #stats/add: the mode page with the zetamac.com form open.
  // Old #stats/<MODE>[/<date>] links land on that mode, or on that day.
  function statsRoute(parts) {
    var date = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : null; };
    ui.statsDay = null; ui.statsRound = null; ui.calMonth = null; ui.extOpen = false;
    var p1 = parts[1];
    if (!p1) ui.statsLevel = 'overview';
    else if (p1 === 'mode') {
      ui.statsLevel = 'mode';
      if (parts[2]) ui.statsMode = decodeURIComponent(parts[2]);
      if (date(parts[3])) ui.calMonth = parts[3].slice(0, 7);
    } else if (p1 === 'facts') { ui.statsLevel = 'facts'; ui.heatView = ['mul', 'div'].indexOf(parts[2]) >= 0 ? parts[2] : 'both';
    } else if (p1 === 'day') { ui.statsLevel = 'day'; ui.statsDay = date(parts[2]) || todayKey(); }
    else if (p1 === 'round') { ui.statsLevel = 'round'; ui.statsRound = decodeURIComponent(parts[2] || ''); }
    else if (p1 === 'add') { ui.statsLevel = 'mode'; ui.extOpen = true; }
    else { ui.statsMode = decodeURIComponent(p1); ui.statsDay = date(parts[2]); ui.statsLevel = ui.statsDay ? 'day' : 'mode'; }
  }

  function playedModes(rounds) { return logModes().filter(function (m) { return S.sessionsForMode(rounds, m).length; }); }

  // Which mode to show: the current or remembered one if it was played (that day, on a day page), else that day's last
  // round's mode; with no choice yet, the benchmark, else the mode you played last.
  function pickMode(rounds, modes, day) {
    var m = ui.statsMode || storedMode();
    if (day) {
      var ofDay = rounds.filter(function (r) { return S.dayKey(r.startedAt) === day && modes.indexOf(S.effMode(r)) >= 0; });
      var playedThen = function (x) { return ofDay.some(function (r) { return S.effMode(r) === x; }); };
      if (ofDay.length && !playedThen(m)) m = playedThen(storedMode()) ? storedMode() : S.effMode(ofDay[ofDay.length - 1]);
    }
    if (modes.indexOf(m) < 0) m = storedMode();
    if (modes.indexOf(m) < 0) {
      var mine = rounds.filter(function (r) { return modes.indexOf(S.effMode(r)) >= 0; });
      m = modes.indexOf('NORMAL120') >= 0 ? 'NORMAL120' : S.effMode(mine[mine.length - 1]);
    }
    return m;
  }

  function renderStats() {
    if (ui.statsLevel === 'facts') return K.renderReview();   // the facts heatmap, also with no rounds
    var rounds = data.rounds, modes = playedModes(rounds);
    if (!modes.length) {
      main.innerHTML = pageHead('Stats', 'No rounds yet. Play one and your stats appear here, or start with <a href="#train/arith/road">Road to 60</a>.') + extForm();
      bindExt(); K.screenKeys = null;
      return;
    }
    tipN = 0;
    if (ui.statsLevel === 'round') statsRoundPage(rounds);
    else if (ui.statsLevel === 'day') statsDayPage(rounds, modes);
    else if (ui.statsLevel === 'mode') statsModePage(rounds, modes);
    else statsOverview(rounds);
  }

  // ---------- shared pieces ----------

  var tipN = 0;
  // A number with its definition: a tooltip on hover and on keyboard focus (CSS only), read by screen readers too.
  function def(html, tip) {
    var id = 'tip-' + (++tipN);
    return '<span class="def" tabindex="0" aria-describedby="' + id + '">' + html + '<span class="tip" role="tooltip" id="' + id + '">' + esc(tip) + '</span></span>';
  }
  var ARROW = { up: '↑', down: '↓', flat: '→' }, ARROW_WORD = { up: 'up', down: 'down', flat: 'about the same' };
  // ↑ +1.2 · ↓ −0.8 · → +0.1 against the 7 days before, or — when either week is empty. fmt formats the difference.
  function arrowHtml(a, fmt) {
    if (!a.dir) return '<span class="arr">—<span class="sr-only"> no comparison: no data in one of the two weeks</span></span>';
    return '<span class="arr"><span aria-hidden="true">' + ARROW[a.dir] + ' ' + fmt(a.diff) + '</span><span class="sr-only">' +
      ARROW_WORD[a.dir] + ', ' + fmt(a.diff) + ' against the 7 days before</span></span>';
  }
  function ppFmt(d) { return (d >= 0 ? '+' : '−') + Math.abs(d * 100).toFixed(1) + '%'; }
  // Mean round score over some days, or null.
  function weekMean(rs, days) {
    var xs = rs.filter(function (r) { return days.indexOf(S.dayKey(r.startedAt)) >= 0; }).map(function (r) { return r.score; });
    return xs.length ? S.mean(xs) : null;
  }
  var ARROW_TIP = 'Against the 7 days before: ↑ or ↓ beyond ±0.5, → inside, — when either week has no round.';
  // Improving (or falling): beyond ±0.2 a practice day and clear of the noise (slope ± 1 standard error); else a plateau.
  function trendWord(t) {
    if (!t.ok) return null;
    if (t.slope > 0.2 && t.slope - t.se > 0) return 'up';
    if (t.slope < -0.2 && t.slope + t.se < 0) return 'down';
    return 'flat';
  }
  function backLink(href, text) { return '<a class="back" href="' + href + '">← ' + esc(text) + '</a> <kbd>Esc</kbd>'; }
  function details(title, body, testid) {
    return '<details class="det" data-testid="' + testid + '"><summary>' + esc(title) + '</summary><div class="det-b">' + body + '</div></details>';
  }

  // ---------- level 1: the overview ----------

  function statsOverview(rounds) {
    var today = todayKey(), snap = CO.snapshot(rounds, today), hl = CO.headline(rounds, today, snap), w = S.weekWindows(today);
    var h = ['<div class="page-head ov-top"><div><h1>Stats</h1></div><div class="actions"><a href="#stats/facts" data-testid="stats-facts-link">Facts heatmap</a> <kbd>R</kbd></div></div>', '<div class="ov">'];

    // 1. The benchmark and 2. the milestones on the way to 60.
    var coach = hl.source === 'coach';
    var src = coach ? 'Based on Road to 60 sessions (block 6)' : hl.source === 'fallback' ? 'No Road to 60 benchmark yet: your Zetamac 120 s days, last 7 days' : 'No Zetamac 120 s round yet';
    var tipV = coach ? 'Mean of your last 3 complete Road to 60 sessions, block 6: the Zetamac 120 s benchmark rounds that end each session (2, or 4 on a test day).'
      : 'Mean of your Zetamac 120 s day averages over the last 7 days. Once you finish a Road to 60 session, this becomes its benchmark.';
    var st = hl.status, status = st.state === 'improving' ? 'Improving: ' + signed(st.slope) + ' per practice day'
      : st.state === 'plateau' ? 'Plateau for ' + plural(Math.max(1, st.days), 'day') : 'Not enough data yet for a trend';
    var stTip = 'A straight line through ' + (coach ? 'your benchmarks' : 'your Zetamac 120 s days') + ' of your last 14 practice days (it needs 4 of them, spanning 7). ' +
      'Improving: over +0.2 a practice day, clear of the noise. Plateau: counted from the last day that beat your best by 1 or more.';
    var MS = CO.MILESTONES, pos = function (v) { return (Math.max(20, Math.min(60, v)) - 20) / 40 * 100; };
    var reached = hl.milestones.filter(function (x) { return x.day; }).map(function (x) { return x.m; });
    h.push('<div class="ov-panel ov-a">' +
      '<section class="ov-head" data-testid="overview-headline" aria-labelledby="ov-h"><h2 class="ov-lab" id="ov-h">Zetamac 120 s: benchmark</h2>' +
      '<p class="ov-big"><span class="ov-num num">' + (hl.value === null ? '–' : def(f1(hl.value), tipV)) + '</span>' +
      (hl.value === null ? '' : def(arrowHtml(hl.arrow, signed), 'The same benchmark over the last 7 days against the 7 days before: ↑ or ↓ beyond ±0.5, → inside, — when either week has none.')) + '</p>' +
      '<p class="ov-src">' + esc(src) + '</p></section>' +
      '<section class="ov-ms" data-testid="overview-milestones" aria-label="Milestones on the way to 60">' +
      '<div class="ms-track" role="img" aria-label="' + esc((hl.value === null ? 'No benchmark yet' : f1(hl.value)) + ' on the way to 60. Milestones reached: ' + (reached.length ? reached.join(', ') : 'none') + '.') + '">' +
      '<span class="ms-fill" style="width:' + (hl.value === null ? 0 : pos(hl.value)).toFixed(1) + '%"></span>' +
      MS.map(function (m) { return '<span class="ms-dot' + (reached.indexOf(m) >= 0 ? ' on' : '') + '" style="left:' + pos(m) + '%"></span>'; }).join('') + '</div>' +
      '<div class="ms-labels" aria-hidden="true"><span style="left:0">20</span>' + MS.map(function (m) { return '<span style="left:' + pos(m) + '%">' + m + '</span>'; }).join('') + '</div>' +
      '<p class="ov-status">' + def(esc(status), stTip) + '</p></section></div>');

    // 3. Three tiles: last 7 days against the 7 before.
    function modeTile(mode, name, key) {
      var rs = rounds.filter(function (r) { return S.effMode(r) === mode; }), now = weekMean(rs, w.now), before = weekMean(rs, w.before);
      return { label: name, value: now === null ? '–' : def(f1(now), 'Mean score of your ' + label(mode) + ' rounds over the last 7 days, zetamac.com scores included.'),
        note: def(arrowHtml(S.arrow(now, before), signed), ARROW_TIP), key: key };
    }
    var normal = rounds.filter(CO.isNormal), within = function (days) { return normal.filter(function (r) { return days.indexOf(S.dayKey(r.startedAt)) >= 0; }); };
    var accNow = S.accuracy(within(w.now)), accBefore = S.accuracy(within(w.before));
    h.push('<div class="ov-tiles" data-testid="overview-tiles">' + stats([
      modeTile('P3', 'Zetamac 60 s', 'ov-speed'), modeTile('P2', 'Foundations', 'ov-found'),
      { label: 'Accuracy', value: accNow === null ? '–' : def(pct(accNow), 'Share of your answered Foundations and Zetamac questions with no wrong attempt, last 7 days.'),
        note: def(arrowHtml(S.arrow(accNow, accBefore, 0.005), ppFmt), 'Against the 7 days before, in percentage points: ↑ (more accurate) or ↓ beyond ±0.5, → inside.'), key: 'ov-acc' }
    ]) + '</div>');

    // 4. What costs the most: Road to 60's own numbers; each line opens Road to 60.
    var cs = CO.costs(snap);
    h.push('<section class="ov-panel ov-costs" data-testid="overview-costs" aria-labelledby="ov-c"><h2 class="ov-lab" id="ov-c">What costs you most</h2>' +
      (cs.length ? '<ol class="ov-cost">' + cs.map(function (c) {
        var p = Math.max(1, Math.round(c.points)), id = 'tip-' + (++tipN);
        var tip = c.id === 'accuracy' ? 'Time lost to wrong attempts, as points of your 120 s score (Road to 60, last 3 to 10 days). Opens Road to 60.'
          : 'Points your 120 s score would gain with this at its Road to 60 target (your median over the last 3 to 10 days). Opens Road to 60.';
        return '<li><a class="def" href="#train/arith/road" aria-describedby="' + id + '"><span class="f">' + esc(c.label) + '</span><span class="m">~' + p + ' ' + (p > 1 ? 'points' : 'point') + '</span>' +
          '<span class="tip" role="tooltip" id="' + id + '">' + esc(tip) + '</span></a></li>';
      }).join('') + '</ol>' : '<p class="mid small">Not enough data yet. Play a few Zetamac rounds and what costs you most shows here.</p>') + '</section>');

    // 5. Activity: the last 28 days and the streak.
    var act = S.activity(rounds, today, 28), n = act.filter(function (x) { return x.played; }).length, streak = S.streak(rounds, today);
    h.push('<section class="ov-panel ov-act" data-testid="overview-activity" aria-label="Activity">' +
      '<div class="act" role="img" aria-label="' + esc('You played on ' + n + ' of the last 28 days') + '">' + act.map(function (x) {
        return '<span class="sq' + (x.played ? ' on' : '') + '" title="' + esc(fmtDay(x.day)) + '"></span>';
      }).join('') + '</div>' +
      '<p class="ov-streak">' + def('Streak: ' + plural(streak, 'day'), 'Days in a row with at least one round, up to today (or up to yesterday while you have not played today).') + '</p></section>');

    // 6. The way in to the detail.
    h.push('<div class="ov-more"><button type="button" id="ov-more" data-testid="overview-more">Detailed analysis → <kbd>D</kbd></button></div>');
    h.push('</div>');
    main.innerHTML = h.join('');
    $('#ov-more').addEventListener('click', openDetail);
    K.screenKeys = function (e) {
      if (e.key === 'd' || e.key === 'D') { openDetail(); return true; }
      return false;
    };
  }
  function openDetail() { go('stats', 'mode/' + encodeURIComponent(ui.statsMode || storedMode() || 'NORMAL120')); }

  // ---------- level 2: one mode ----------

  // The picker: the Zetamac modes always shown; Road to 60 drills and the other modes in groups, collapsed unless the
  // mode shown is inside. One entry per matrix range, Finance kind, Learn lesson or × ÷ mix group, with a select for its variants.
  function modePicker(modes, m) {
    var g = P.modeGroups(modes), cur = null;
    function btn(e) {
      var on = e.variants.indexOf(m) >= 0, to = on ? m : e.variants[e.variants.length - 1];
      if (on) cur = e;
      return '<button type="button" data-smode="' + esc(to) + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + esc(e.label.replace(/^Road to 60: /, '')) + '</button>';
    }
    var h = ['<div class="stats-pick" data-testid="stats-modes">'];
    if (g.main.length) h.push('<div class="seg" role="group" aria-label="Zetamac modes">' + g.main.map(btn).join('') + '</div>');
    [['drills', 'Road to 60 drills'], ['other', 'Other modes']].forEach(function (x) {
      var list = g[x[0]];
      if (!list.length) return;
      var inside = list.some(function (e) { return e.variants.indexOf(m) >= 0; });
      h.push('<details class="pick-g" data-testid="stats-group-' + x[0] + '"' + (inside ? ' open' : '') + '><summary>' + x[1] + ' <span class="mid">(' + list.length + ')</span></summary>' +
        '<div class="seg" role="group" aria-label="' + x[1] + '">' + list.map(btn).join('') + '</div></details>');
    });
    if (cur && cur.variants.length > 1) {
      h.push('<label class="field pick-var" for="smode-var">' + esc(cur.label) + '<select id="smode-var">' + cur.variants.map(function (v) {
        return '<option value="' + esc(v) + '"' + (v === m ? ' selected' : '') + '>' + esc(label(v)) + '</option>';
      }).join('') + '</select></label>');
    }
    h.push('</div>');
    return h.join('');
  }

  var NORMAL_FORMAT = ['P2', 'P3', 'NORMAL120'];
  function isBenchRound(r) { return !!(r.coach && r.coach.block === 6); }

  function statsModePage(rounds, modes) {
    var m = pickMode(rounds, modes, null);
    ui.statsMode = m; storeMode(m);
    if (!ui.extOpen) setHash('stats', 'mode/' + encodeURIComponent(m));
    var today = todayKey(), w = S.weekWindows(today), bench = m === 'NORMAL120' && !!ui.benchOnly;
    // "Benchmark only": this mode's rounds are the coach block 6 ones; the other modes stay, so day numbers stay global.
    var pool = bench ? rounds.filter(function (r) { return S.effMode(r) !== m || isBenchRound(r); }) : rounds;
    var mine = pool.filter(function (r) { return S.effMode(r) === m; });
    var ss = S.sessionsForMode(pool, m), allDays = S.sessionDays(rounds);
    var h = [pageHead('Stats', backLink('#stats', 'Overview'))];
    h.push(modePicker(modes, m));
    if (m === 'NORMAL120') {
      h.push('<div class="seg stats-bench" role="group" aria-label="Which 120 s rounds" data-testid="stats-bench">' + [[false, 'All 120 s rounds'], [true, 'Benchmark only']].map(function (o) {
        var on = bench === o[0];
        return '<button type="button" data-bench="' + o[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + o[1] + '</button>';
      }).join('') + '</div>');
    }
    if (!ss.length) {
      h.push('<p class="mid" data-testid="stats-no-bench">No Road to 60 benchmark round yet: they are the Zetamac 120 s rounds that end each Road to 60 session.</p>');
      h.push(extForm());
      main.innerHTML = h.join('');
      bindModePage(m);
      return;
    }

    // Three tiles.
    var which = m === 'NORMAL120' ? (bench ? ', benchmark rounds' : ', all 120 s rounds') : '';
    var now = weekMean(mine, w.now), before = weekMean(mine, w.before), goal = THRESHOLDS[m] || null;
    var t = S.trend(ss, goal, allDays.length), tw = trendWord(t);
    var best = Math.max.apply(null, ss.map(function (s) { return s.stats.best; }));
    var bestDay = ss.filter(function (s) { return s.stats.best === best; })[0].day;
    h.push(stats([
      { label: 'Last 7 days' + which, value: now === null ? '–' : def(f1(now), 'Mean score of these rounds over the last 7 days.'),
        note: now === null ? 'No round in the last 7 days' : def(arrowHtml(S.arrow(now, before), signed), ARROW_TIP), key: 'stats-week' },
      { label: 'Best (all time)' + which, value: def(String(best), 'Your highest single round score here, and the day you first scored it.'), note: esc(fmtDay(bestDay)), key: 'stats-best' },
      { label: 'Trend', value: !tw ? '–' : def(tw === 'flat' ? 'Plateau' : signed(t.slope), 'A straight line through your day averages of your last 14 practice days (it needs 4 of them, spanning 7). ' +
          'A move counts beyond ±0.2 points a practice day, clear of the noise; anything less is a plateau.'),
        note: !tw ? 'Needs 4 practice days within your last 14' : tw === 'flat' ? signed(t.slope) + ' per practice day, within the noise' : 'Points per practice day', key: 'stats-trend' }
    ]));

    // The progress chart: one point per day; a click or Enter opens that day.
    var lg = [{ kind: 'line', label: 'Day average' }, { kind: 'dots', label: 'Best of the day' }];
    if (goal) lg.push({ kind: 'dash', label: 'Goal ' + goal });
    h.push('<section class="sec" data-testid="stats-chart">' + C.legend(lg) + C.line({
      xs: ss.map(function (s) { return s.number; }), xName: 'Day ', endLabel: true, picks: ss.map(function (s) { return s.day; }),
      series: [{ ys: ss.map(function (s) { return s.stats.avg; }), kind: 'line', name: 'average' }, { ys: ss.map(function (s) { return s.stats.best; }), kind: 'dots', name: 'best of the day' }],
      hline: goal, label: label(m) + ' day averages', h: 180
    }) + '<p class="small mid chart-note">Click a day, or focus the chart and press Enter, to open it.</p>' +
      C.table(['Day', 'Average', 'Best of the day', 'Rounds'], ss.map(function (s) { return [s.number, f1(s.stats.avg), s.stats.best, s.scores.length]; })) + '</section>');

    // The calendar: a day played opens it.
    var month = ui.calMonth || ss[ss.length - 1].day.slice(0, 7);
    ui.calMonth = month;

    // Details, closed until asked for.
    var det = [];
    var beforeDays = S.sessionDays(mine).filter(function (d) { return d < w.now[0]; });
    var opNow = S.opMedians(mine, w.now), opBefore = S.opMedians(mine, beforeDays);
    var opRows = ['add', 'sub', 'mul', 'div'].filter(function (op) { return opNow[op] !== null || opBefore[op] !== null; }).map(function (op) {
      var a = opNow[op], b = opBefore[op];
      return '<tr><td>' + OP_SYM[op] + ' ' + OP_NAME[op].toLowerCase() + '</td><td class="n">' + (a === null ? '–' : sec(a)) + '</td><td class="n">' + (b === null ? '–' : sec(b)) +
        '</td><td class="n">' + (a === null || b === null ? '–' : '<b>' + dsec(a - b) + '</b>') + '</td></tr>';
    });
    if (opRows.length) det.push(details('Time per operation', '<p class="sec-intro">Median time per answer over the last 7 days, against every day before.</p>' +
      '<table class="compact" data-testid="stats-ops"><tr><th scope="col">Operation</th><th scope="col" class="n">Last 7 days</th><th scope="col" class="n">Before</th>' +
      '<th scope="col" class="n">Change</th></tr>' + opRows.join('') + '</table>', 'stats-d-ops'));
    var ri = S.roundIndexAverages(rounds.filter(function (r) { return !r.coach; }), m);
    if (ri.length >= 3) det.push(details('Round of the day', '<p class="sec-intro">Average score by round number within a day. A rising start is your warm-up; a drop at the end is fatigue. ' +
      'Road to 60 session rounds are left out: the plan sets their order.</p>' + roundChart(ri, label(m) + ' average score by round of the day'), 'stats-rounds'));
    if (NORMAL_FORMAT.indexOf(m) >= 0) {
      var est = CO.estimate(CO.categoryStats(rounds));
      if (est.coverage > 0) det.push(details('Road to 60 categories', categoriesTable(est, CO.mastered(rounds), 'stats-categories'), 'stats-d-cats'));
    }
    var lines = S.weakLines(S.drillTargets(S.factStats(mine)), 10);
    if (lines.length) det.push(details('Weak facts', '<p class="sec-intro">From this mode\'s rounds, slowest first, with your median time.</p><ol class="weak">' +
      lines.map(function (l) { return '<li><span class="f">' + esc(l.label) + '</span><span class="m">' + sec(l.ms) + ', ' + l.status + '</span></li>'; }).join('') + '</ol>', 'stats-d-weak'));
    // The calendar, with the details beside it (below it on a phone).
    h.push('<section class="sec stats-cal">' + calendar(month, ss, allDays, null) +
      '<div class="stats-details" aria-label="Details">' + (det.length ? det.join('') : '<p class="mid small">No details for this mode yet.</p>') + '</div></section>');

    h.push(extForm());
    main.innerHTML = h.join('');
    C.bind(main);
    bindModePage(m);
  }

  function bindModePage(m) {
    function show(x) {
      ui.statsMode = x; ui.calMonth = null; ui.extOpen = false;
      renderStats();
      var again = $('[data-smode="' + x + '"]') || $('#smode-var'); if (again) again.focus();
    }
    $$('[data-smode]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-smode')); }); });
    var sel = $('#smode-var');
    if (sel) sel.addEventListener('change', function () { show(sel.value); });
    $$('[data-bench]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.benchOnly = b.getAttribute('data-bench') === 'true';
        renderStats();
        var again = $('[data-bench="' + ui.benchOnly + '"]'); if (again) again.focus();
      });
    });
    $$('.cal-d[data-day]').forEach(function (b) { b.addEventListener('click', function () { go('stats', 'day/' + b.getAttribute('data-day')); }); });
    var prev = $('#cal-prev'), next = $('#cal-next');
    if (prev) prev.addEventListener('click', function () { ui.calMonth = shiftMonth(ui.calMonth, -1); renderStats(); $('#cal-prev').focus(); });
    if (next) next.addEventListener('click', function () { ui.calMonth = shiftMonth(ui.calMonth, 1); renderStats(); $('#cal-next').focus(); });
    var chart = $('[data-testid="stats-chart"] svg.chart');
    if (chart) chart.addEventListener('chartpick', function (e) { go('stats', 'day/' + e.detail.pick); });
    bindExt();
    K.screenKeys = function (e) {
      if (e.key === 'Escape') { go('stats'); return true; }
      return false;
    };
  }

  // Month grid, Monday first. Days you played this mode are buttons; days with only other modes get a dot.
  function calendar(month, ss, allDays, sel) {
    var p = month.split('-').map(Number), y = p[0], m0 = p[1] - 1;
    var n = new Date(y, m0 + 1, 0).getDate(), lead = (new Date(y, m0, 1).getDay() + 6) % 7, today = todayKey();
    var byDay = {};
    ss.forEach(function (s) { byDay[s.day] = s; });
    var first = (ss[0] ? ss[0].day : today).slice(0, 7), now = today.slice(0, 7);
    var cells = [];
    for (var i = 0; i < 7; i++) cells.push('<span class="cal-wd" aria-hidden="true">' + esc(wdFmt.format(new Date(2024, 0, 1 + i))) + '</span>');
    for (i = 0; i < lead; i++) cells.push('<span class="cal-d blank"></span>');
    for (var d = 1; d <= n; d++) {
      var k = keyOf(y, m0, d), s = byDay[k], cls = 'cal-d' + (k === today ? ' today' : '');
      if (s) {
        cells.push('<button type="button" class="' + cls + ' on' + (k === sel ? ' sel' : '') + '" data-day="' + k + '"' + (sel ? ' aria-pressed="' + (k === sel) + '"' : '') +
          ' aria-label="' + esc(longDayFmt.format(dateOf(k))) + ', ' + plural(s.scores.length, 'round') + ', average ' + f1(s.stats.avg) + '">' + d + '</button>');
      } else cells.push('<span class="' + cls + (allDays.indexOf(k) >= 0 ? ' other' : '') + '">' + d + '</span>');
    }
    return '<div class="cal" data-testid="stats-calendar"><div class="cal-head"><span class="cal-m">' + esc(monthFmt.format(new Date(y, m0, 1))) + '</span>' +
      '<button type="button" class="icon" id="cal-prev" aria-label="Previous month"' + (month <= first ? ' disabled' : '') + '>‹</button>' +
      '<button type="button" class="icon" id="cal-next" aria-label="Next month"' + (month >= now ? ' disabled' : '') + '>›</button></div>' +
      '<div class="cal-grid">' + cells.join('') + '</div>' +
      '<p class="small cal-key">Filled: days you played this mode; each opens that day. Dot: other modes only.</p></div>';
  }

  // ---------- level 3: one day, one round ----------

  function statsDayPage(rounds, modes) {
    var inModes = function (r) { return modes.indexOf(S.effMode(r)) >= 0; };
    var day = ui.statsDay, ofDay = function (d) { return rounds.filter(function (r) { return S.dayKey(r.startedAt) === d && inModes(r); }); };
    if (!ofDay(day).length) {   // nothing that day (E before today's first round): the last day played up to it
      var played = S.sessionDays(rounds.filter(inModes)), upTo = played.filter(function (d) { return d <= day; });
      day = upTo.length ? upTo[upTo.length - 1] : played[played.length - 1];
    }
    ui.statsDay = day;
    var m = pickMode(rounds, modes, day);
    ui.statsMode = m; storeMode(m);
    setHash('stats', 'day/' + day);
    var dayModes = [];
    ofDay(day).forEach(function (r) { var x = S.effMode(r); if (dayModes.indexOf(x) < 0) dayModes.push(x); });
    var mine = rounds.filter(function (r) { return S.effMode(r) === m; });
    var ss = S.sessionsForMode(rounds, m), days = ss.map(function (s) { return s.day; }), at = days.indexOf(day);
    var h = [pageHead('Stats', backLink('#stats/mode/' + encodeURIComponent(m), label(m)))];
    if (dayModes.length > 1) {
      h.push('<div class="seg stats-day-modes" role="group" aria-label="Modes played that day" data-testid="stats-day-modes">' + dayModes.map(function (x) {
        return '<button type="button" data-dmode="' + esc(x) + '" aria-pressed="' + (x === m) + '"' + (x === m ? ' class="on"' : '') + '>' + esc(label(x)) + '</button>';
      }).join('') + '</div>');
    }
    h.push('<div class="day-panel" data-testid="stats-day">' + dayPanel(mine, ss, day, m) + '</div>');
    h.push('<p class="small mid">' + (days.length > 1 ? '<kbd>←</kbd> <kbd>→</kbd> other days of ' + esc(label(m)) + '. ' : '') + 'A score opens that round.</p>');
    main.innerHTML = h.join('');
    $$('[data-dmode]').forEach(function (b) {
      b.addEventListener('click', function () { ui.statsMode = b.getAttribute('data-dmode'); renderStats(); var again = $('[data-dmode="' + ui.statsMode + '"]'); if (again) again.focus(); });
    });
    $$('.del').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), r = data.rounds.filter(function (x) { return x.id === id; })[0];
        if (!r) return;
        if (confirm('Delete this ' + label(S.effMode(r)) + ' round (score ' + r.score + ', ' + fmtDay(S.dayKey(r.startedAt)) + ')? This cannot be undone.')) {
          data.rounds = data.rounds.filter(function (x) { return x.id !== id; });
          save(); renderStats();
          announce('Round deleted.');
        }
      });
    });
    K.screenKeys = function (e) {
      if (e.key === 'ArrowLeft' && at > 0) { go('stats', 'day/' + days[at - 1]); return true; }
      if (e.key === 'ArrowRight' && at >= 0 && at < days.length - 1) { go('stats', 'day/' + days[at + 1]); return true; }
      if (e.key === 'Escape') { go('stats', 'mode/' + encodeURIComponent(m)); return true; }
      return false;
    };
  }

  // The chosen day, for one mode: scores (each opens its round; × deletes one), time and accuracy against your usual,
  // pace, fatigue, the 5 worst questions.
  function dayPanel(mine, ss, day, m) {
    var s = ss.filter(function (x) { return x.day === day; })[0], rep = S.sessionReport(mine, day), sc = rep.scores[0];
    var n = S.sessionDays(data.rounds).indexOf(day) + 1, h = [];
    h.push('<h2 class="day-h" data-testid="day-title">' + esc(longDayFmt.format(dateOf(day))) + '</h2>' +
      '<p class="sub">' + esc(label(m)) + ', day ' + n + ' of practice' + (day === todayKey() ? ', today' : '') + '</p>');
    h.push('<ul class="chips" data-testid="day-scores">' + s.rounds.map(function (r) {
      return '<li><a class="num chip-l" href="#stats/round/' + encodeURIComponent(r.id) + '" aria-label="Open the round with score ' + r.score + '">' + r.score + (r.mode === 'EXTERNAL' ? '*' : '') + '</a>' +
        '<button type="button" class="del" data-id="' + esc(r.id) + '" aria-label="Delete round with score ' + r.score + '" title="Delete this round">×</button></li>';
    }).join('') + '</ul>');
    h.push(facts([
      ['Average', f1(s.stats.avg)],
      ['Median time', rep.median ? sec(rep.median) : '–'],
      rep.usualMedian ? ['Usually', sec(rep.usualMedian)] : null,
      ['First-try accuracy', rep.questions ? pct(1 - rep.wrong) : '–']
    ]));
    var pace = rep.pace[0];
    if (pace && pace.change !== null) h.push('<p>' + (Math.abs(pace.change) < 0.05 ? 'Your pace stays steady to the end of the clock.' :
      'You are <b>' + Math.round(Math.abs(pace.change) * 100) + '% ' + (pace.change > 0 ? 'slower' : 'faster') + '</b> in the last third of the clock than in the first.') + '</p>');
    if (sc && sc.fatigue) h.push('<p class="notice strong">Fatigue: your last 3 rounds were ' + sc.fatigue.last.join(', ') + ', against ' + f1(sc.fatigue.base) + ' for your first 3.</p>');
    if (s.rounds.some(function (r) { return r.mode === 'EXTERNAL'; })) h.push('<p class="small">* Played on zetamac.com: score only.</p>');
    if (rep.mistakes.length) {
      h.push('<h3 class="sub-h">Slowest and wrong</h3><ol class="slow-list" data-testid="day-mistakes">' + rep.mistakes.slice(0, 5).map(function (e) {
        var ans = e.q.answerText !== undefined ? e.q.answerText : e.q.answer;
        return '<li><span class="num">' + esc(e.q.shown) + ' = ' + esc(ans) + '</span><span class="m">' +
          (e.wrong ? plural(e.wrong, 'wrong attempt') : sec(e.slowest)) + '</span><span class="small">' + esc(e.advice) + '</span></li>';
      }).join('') + '</ol>');
    } else if (rep.questions) h.push('<p class="mid">No wrong attempts and no freezes.</p>');
    return h.join('');
  }

  var timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });

  // One past round, read-only: the end screen's analysis as it read then (S.roundReport asOf the round).
  function statsRoundPage(rounds) {
    var r = rounds.filter(function (x) { return x.id === ui.statsRound; })[0];
    if (!r) {
      main.innerHTML = pageHead('Stats', 'This round is no longer in your data. ' + backLink('#stats', 'Overview'));
      K.screenKeys = function (e) { if (e.key === 'Escape') { go('stats'); return true; } return false; };
      return;
    }
    var m = S.effMode(r), day = S.dayKey(r.startedAt), at = new Date(r.startedAt);
    var h = [pageHead('Stats', backLink('#stats/day/' + day, fmtDay(day))), '<div class="end round-page" data-testid="stats-round">'];
    h.push(endHead(r.score, label(m), longDayFmt.format(at) + ', ' + timeFmt.format(at) + (r.coach ? ', Road to 60 block ' + r.coach.block : r.extra ? ', extra' : '')));
    if (r.mode === 'EXTERNAL') h.push('<p class="mid">Played on zetamac.com: score only, no per-question data.</p>');
    else if (r.mode === 'INTERVIEW') h = h.concat(interviewBody(r));
    else h = h.concat(endBody(r, S.roundReport(rounds, r, r.startedAt), false));
    h.push('</div>');
    main.innerHTML = h.join('');
    C.bind(main);
    K.screenKeys = function (e) {
      if (e.key === 'Escape') { ui.statsMode = m; go('stats', 'day/' + day); return true; }
      return false;
    };
  }

  // zetamac.com scores: a small form at the bottom of Stats (it was in the Log).
  function extForm() {
    return '<details class="ext" id="ext-box"' + (ui.extOpen ? ' open' : '') + '><summary>Add scores from zetamac.com</summary>' +
      '<form id="ext" class="inline-form">' +
      '<label class="field" for="ext-mode">Mode<select id="ext-mode" name="mode">' + ['TABLES', 'P2', 'P3', 'NORMAL120'].map(function (x) {
        return '<option value="' + x + '"' + (x === ui.extMode ? ' selected' : '') + '>' + label(x) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="field" for="ext-date">Date<input type="date" id="ext-date" name="date" autocomplete="off" value="' + todayKey() + '"></label>' +
      '<label class="field grow" for="ext-scores">Scores, separated by commas<input id="ext-scores" name="scores" autocomplete="off" inputmode="numeric" spellcheck="false" placeholder="28, 24, 25…"></label>' +
      '<button type="submit">Save rounds</button></form>' +
      '<p id="ext-msg" class="small" aria-live="polite">' + esc(ui.extMsg || 'They count like your own rounds, without per-question data.') + '</p></details>';
  }

  function bindExt() {
    ui.extMsg = null;
    $('#ext-box').addEventListener('toggle', function () { ui.extOpen = this.open; });
    $('#ext').addEventListener('submit', function (e) {
      e.preventDefault();
      var mode = $('#ext-mode').value, day = $('#ext-date').value || todayKey();
      var scores = $('#ext-scores').value.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (!scores.length || scores.some(function (x) { return !isFinite(x) || x < 0 || Math.floor(x) !== x; })) {
        $('#ext-msg').textContent = 'Type whole-number scores separated by commas, for example 28, 24, 25.';
        $('#ext-scores').focus();
        return;
      }
      var p = day.split('-').map(Number), base;
      if (day === todayKey()) base = Date.now() - scores.length * 1000;
      else base = new Date(p[0], p[1] - 1, p[2], 12, 0, 0).getTime();
      scores.forEach(function (sc, i) {
        data.rounds.push({
          id: Store.uuid(), startedAt: new Date(base + i * 1000).toISOString(), mode: 'EXTERNAL', linkedMode: mode,
          settings: G.modeSettings(mode), score: sc, questions: []
        });
      });
      data.rounds.sort(function (a, b) { return a.startedAt < b.startedAt ? -1 : 1; });
      save();
      // Show what was saved: its mode on the mode page, the month of that day, the form still open with the message.
      ui.statsLevel = 'mode'; ui.statsMode = mode; ui.calMonth = S.dayKey(new Date(base).toISOString()).slice(0, 7);
      ui.extOpen = true; ui.extMode = mode; ui.benchOnly = false;
      var msg = 'Saved ' + plural(scores.length, 'round') + ' to ' + label(mode) + '.';
      renderStats();
      $('#ext-msg').textContent = msg;
    });
  }

  // ---------- Round-of-the-day chart (Stats and Road to 60) ----------

  // Average score by round number within a day (S.roundIndexAverages): a line with dots on rounds 1–12+, ticks
  // 1, 3, 6, 9, 12+, values on hover/focus and in the table. Used by every mode panel and the Road to 60 warm-up curve.
  var ROUND_TICKS = [1, 3, 6, 9, 12];
  function roundChart(curve, name) {
    var lbl = function (x) { return x >= S.ROUND_CAP ? S.ROUND_CAP + '+' : String(x); };
    return C.line({
      xs: curve.map(function (x) { return x.idx; }), xDomain: [1, S.ROUND_CAP], xTicks: ROUND_TICKS, xFmt: lbl, h: 120, label: name,
      series: [{ ys: curve.map(function (x) { return x.avg; }), kind: 'line', marks: true, name: 'average' }],
      tips: curve.map(function (x) {
        return { t: 'Round ' + x.label + ' of a day', rows: [{ v: f1(x.avg), l: 'average score', k: 'line' }, { v: String(x.days), l: 'days' }, { v: String(x.n), l: x.n === 1 ? 'round' : 'rounds' }] };
      })
    }) + C.table(['Round of the day', 'Average', 'Days', 'Rounds'], curve.map(function (x) { return [x.label, f1(x.avg), x.days, x.n]; }));
  }

  K.statsRoute = statsRoute;
  K.renderStats = renderStats;
  K.roundChart = roundChart;
  AT.UI.addScreen('stats', renderStats);
})();
