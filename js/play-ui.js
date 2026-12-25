/*
 * play-ui.js — Play: the mode list, launching rounds, the weak-fact drill page and the Custom form.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit, ui = K.ui;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var logModes = K.logModes, OP_NAME = K.OP_NAME, esc = K.esc, $ = K.$, $$ = K.$$, save = K.save, announce = K.announce, todayKey = K.todayKey, sec = K.sec, label = K.label, seed = K.seed, plural = K.plural, pageHead = K.pageHead, section = K.section, facts = K.facts, frow = K.frow, go = K.go, route = K.route;
  function showEnd() { return K.showEnd.apply(null, arguments); }
  function showInterviewEnd() { return K.showInterviewEnd.apply(null, arguments); }
  function signedIn() { return K.signedIn.apply(null, arguments); }

  // Play's first page and first mode is the benchmark, Zetamac Normal 120 s (key 1).
  var MODES = [
    { id: 'NORMAL120', label: 'Interview-ready', desc: 'Zetamac Normal, 120 seconds: the benchmark' },
    { id: 'TABLES', label: 'Tables', desc: '× and ÷ up to 12 × 12' },
    { id: 'P2', label: 'Foundations', desc: '× and ÷, one number up to 100' },
    { id: 'P3', label: 'Speed', desc: 'Zetamac Normal, 60 seconds' },
    { id: 'DRILL', label: 'Weak-fact drill', desc: 'Your slowest facts' },
    { id: 'INTERVIEW', label: 'Interview sim', desc: '80 questions in 8 minutes' },
    { id: 'CUSTOM', label: 'Custom', desc: 'Your own operations and ranges' },
    { id: 'SQUARES', label: 'Squares', desc: '11² to 30², and squares near 50 and 100' },
    { id: 'PERCENT', label: '% and fractions', desc: 'Percentages, fractions and decimals' },
    { id: 'TRICKS', label: 'Mixed tricks', desc: '× 11, × 25, near 100, squares' }
  ];
  // Takes the Tables row (row 2) once the tables grid is measured (P.recommend's warmMode): same key, plain Tables moves to T.
  var WTABLES_MODE = { id: 'WTABLES', label: 'Weighted tables', desc: 'Tables, your slow facts more often' };
  function modesFor(rec) {
    return rec.warmMode === 'WTABLES' ? MODES.map(function (m) { return m.id === 'TABLES' ? WTABLES_MODE : m; }) : MODES;
  }
  // Keys 1–9 then 0 choose a mode, in this order.
  var MODE_GROUPS = [['Zetamac', 0, 4], ['Training', 4, 7], ['Tricks', 7, 10]];
  // ---------- launching rounds ----------

  // `tag` marks a Road to 60 session round ({ block, test }); any other round finished once today's session is done is extra.
  function baseOpts(mode, settings, onEnd, tag) {
    return {
      mode: mode, settings: settings, duration: settings.duration, countdown: data.settings.countdown,
      onEnd: function (round) {
        if (tag) round.coach = tag;
        else if (CO.isExtraNow(data.rounds, S.dayKey(round.startedAt))) round.extra = true;
        data.rounds.push(round); save(); onEnd(round);
      },
      onAbort: function () { route(); }
    };
  }

  // `again` is what "Play again" runs (same settings, fresh questions).
  function launchZetamac(mode, settings, makeGen, again, tag) {
    var o = baseOpts(mode, settings, function (round) { showEnd(round, again); }, tag);
    o.generator = makeGen();
    Game.startZetamac(o);
  }

  function playStandard(mode) {
    var s = G.modeSettings(mode);
    launchZetamac(mode, s, function () { return G.makeGenerator(s, G.mulberry32(seed())); }, function () { playStandard(mode); });
  }

  function playCustom(settings) {
    data.settings.custom = settings; save();
    launchZetamac('CUSTOM', settings, function () { return G.makeGenerator(settings, G.mulberry32(seed())); }, function () { playCustom(settings); });
  }

  // Weak-fact drill: recomputed each time so a replay targets the latest weak facts.
  function playWeakDrill() {
    var pool = S.drillPool(S.drillTargets(S.factStats(data.rounds)));
    var s = G.modeSettings('P2'); s.source = 'weak';
    launchZetamac('DRILL', s, function () {
      return G.makeMixedGenerator({ pool: pool, share: 0.7, base: G.modeSettings('P2'), rng: G.mulberry32(seed()) });
    }, playWeakDrill);
  }

  // Weighted tables: every × and ÷ table fact (each division direction apart), picked in proportion to (your time on it)².
  function playWeightedTables(tag) {
    var pool = S.tableWeights(S.tableCells(data.rounds));
    var s = G.modeSettings('TABLES'); s.source = 'weighted';
    launchZetamac('WTABLES', s, function () {
      return G.makeMixedGenerator({ pool: pool, share: 1, base: G.modeSettings('TABLES'), rng: G.mulberry32(seed()) });
    }, tag ? playCoach : function () { playWeightedTables(); }, tag);
  }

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

  // Replay exact questions: `share` of them from the list, the rest from `base` settings.
  function playPool(questions, share, base, source) {
    var pool = questions.map(function (q) { return { q: { op: q.op, a: q.a, b: q.b, type: q.type }, weight: 1 }; });
    var s = JSON.parse(JSON.stringify(base.types ? { types: base.types, duration: 60 } : { ops: base.ops, ranges: base.ranges, duration: 60 })); s.source = source;
    launchZetamac('DRILL', s, function () {
      return G.makeMixedGenerator({ pool: pool, share: share, base: s, rng: G.mulberry32(seed()) });
    }, function () { playPool(questions, share, base, source); });
  }

  function playMistakes() {
    var qs = S.mistakes(data.rounds);
    if (!qs.length) { announce('Nothing to replay: no wrong or slow answers in your last 3 days.'); return; }
    playPool(qs, 1, G.modeSettings('P2'), 'mistakes');
  }

  function playInterview() {
    var neg = Number(data.settings.negMark) || 0;
    var s = { duration: 480, count: 80, negMark: neg };
    var o = baseOpts('INTERVIEW', s, function (round) { showInterviewEnd(round); });
    o.generator = G.makeInterviewGenerator(G.mulberry32(seed()));
    o.count = 80; o.negMark = neg;
    Game.startInterview(o);
  }

  // 2 × 2 matrices. With `replay` (slow questions from an end screen), about 70% of matrices come from it.
  function playMatrix(settings, replay) {
    // Rounds store the resolved range: { lo, hi, duration } (custom: true when chosen by hand).
    var r = G.matrixRange(settings), s = { lo: r.lo, hi: r.hi, duration: settings.duration || 60 };
    if (settings.custom) s.custom = true;
    if (replay) s.source = 'slow';
    var rng = G.mulberry32(seed()), fresh = G.makeMatrixGenerator(s, rng);
    var o = baseOpts('MATRIX', s, function (round) { showEnd(round, function () { playMatrix(settings, replay); }); });
    o.generator = replay ? { next: function () {
      if (rng() < 0.7) { var q = replay[Math.floor(rng() * replay.length)]; return G.makeMatrix(q.a, q.b); }
      return fresh.next();
    } } : fresh;
    Game.startMatrix(o);
  }

  function startMode(id) {
    if (id === 'DRILL') go('drill');
    else if (id === 'INTERVIEW') playInterview();
    else if (id === 'CUSTOM') submitCustom();
    else if (id === 'WTABLES') playWeightedTables();
    else playStandard(id);
  }

  // ---------- Play (home) ----------

  // The hero names whatever is selected, so the big button and Enter always do the same thing.
  function renderPlay() {
    var rounds = data.rounds, st = data.settings;
    var info = P.current(rounds, st.stepOverride), cur = info.current, step = cur.step;
    var today = todayKey(), rec = P.recommend(rounds, info, today);
    var modes = modesFor(rec);
    // Play is the list of modes, nothing recommended; Road to 60 is where the day is planned.
    if (!ui.sel || !modes.some(function (m) { return m.id === ui.sel; })) ui.sel = modes[0].id;
    var h = [pageHead('Play', 'One round of any mode. For a plan, use <a href="#road">Road to 60</a>.')];

    // Notices: step completion (once), fatigue, backup reminder.
    var notes = [];
    info.all.forEach(function (p, i) {
      if (p.completed && st.announced.indexOf(p.step.id) < 0) {
        var next = P.STEPS[i + 1];
        notes.push('<p class="notice strong">Step ' + p.step.n + ', ' + esc(p.step.name) + ', complete on day ' + p.completedAt + '. ' +
          (next ? 'Next: step ' + next.n + ', ' + esc(next.name) + ', ' + esc(next.desc) + ', average ' + next.threshold + ' or more.' : 'That was the last step.') + '</p>');
        st.announced.push(p.step.id);
        save();
      }
    });
    logModes().forEach(function (m) {
      var ss = S.sessionsForMode(rounds, m).filter(function (s) { return s.day === today; });
      if (ss.length && S.fatigue(ss[0].scores)) notes.push('<p class="notice strong">Your ' + label(m) + ' scores are dropping. Stop here or take a 10-minute break.</p>');
    });
    // Old saves hold 8 seeded zetamac rounds. Ask for a backup once there is something worth keeping.
    var own = rounds.filter(function (r) { return r.id.indexOf('seed-') !== 0; }).length;
    if (st.lastExport && !signedIn()) {
      var days = Math.floor((Date.now() - Date.parse(st.lastExport)) / 86400000);
      if (days >= 7) notes.push('<p class="notice quiet">Your last backup is ' + days + ' days old. Export a new one in Settings.</p>');
    } else if (own >= 10 && !signedIn()) notes.push('<p class="notice quiet">You have ' + own + ' rounds and no backup yet. Export one in Settings.</p>');
    if (notes.length) h.push('<div class="notices">' + notes.join('') + '</div>');

    // All modes, in two groups; Custom's form opens under its row.
    var body = [];
    MODE_GROUPS.forEach(function (g) {
      body.push('<h3 class="group">' + g[0] + '</h3><ol class="modes">');
      modes.slice(g[1], g[2]).forEach(function (m, j) {
        var i = g[1] + j;
        body.push('<li><button type="button" class="mode' + (ui.sel === m.id ? ' sel' : '') + '" data-mode="' + m.id + '"' +
          ' aria-pressed="' + (ui.sel === m.id) + '">' +
          '<span class="k">' + modeKey(i) + '</span><span class="nm">' + esc(m.label) + '</span><span class="ds">' + esc(m.desc) + '</span>' +
          '<span class="tag"></span></button>' + (ui.sel === m.id && m.id === 'CUSTOM' ? customPanel() : '') + '</li>');
        // Once Weighted tables holds the Tables row, plain Tables sits under it on key T (outside 1–9 0 and the arrows).
        if (m.id === 'WTABLES') body.push('<li><button type="button" class="mode" data-mode="TABLES" data-testid="play-plain-tables">' +
          '<span class="k">T</span><span class="nm">Tables</span><span class="ds">Every fact equally often</span><span class="tag"></span></button></li>');
      });
      body.push('</ol>');
    });
    // Matrices last: its own page with its options.
    body.push('<h3 class="group">Matrices</h3><ol class="modes"><li><a class="mode" href="#matrices" data-testid="play-matrices">' +
      '<span class="k">X</span><span class="nm">Matrices</span><span class="ds">2 × 2 matrix products</span><span class="tag"></span></a></li></ol>');
    // Combinatorics under it: a trick mode (n!, n choose k) on key K, outside 1–9 0 and the arrows.
    body.push('<h3 class="group">Combinatorics</h3><ol class="modes"><li><button type="button" class="mode" data-mode="COMBI" data-testid="play-combi">' +
      '<span class="k">K</span><span class="nm">Combinatorics</span><span class="ds">n! and n choose k, n up to 10</span><span class="tag"></span></button></li></ol>');
    h.push('<div data-testid="play-modes">' + body.join('') + '</div>');
    main.innerHTML = h.join('');

    // A click starts the mode; Custom opens its form first.
    $$('button.mode').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-mode');
        if (id !== 'CUSTOM') { startMode(id); return; }
        ui.sel = id; renderPlay(); var again = $('.mode[data-mode="' + id + '"]'); if (again) again.focus();
      });
    });
    if (ui.sel === 'CUSTOM') bindCustom();

    K.screenKeys = function (e) {
      var ids = modes.map(function (m) { return m.id; }), i = ids.indexOf(ui.sel);
      if ((e.key === 't' || e.key === 'T') && rec.warmMode === 'WTABLES') { playStandard('TABLES'); return true; }
      if (e.key === 'k' || e.key === 'K') { playStandard('COMBI'); return true; }
      if (/^[0-9]$/.test(e.key) && ids[(+e.key + 9) % 10]) { ui.sel = ids[(+e.key + 9) % 10]; renderPlay(); return true; }
      if (e.key === 'ArrowDown') { ui.sel = ids[(i + 1) % ids.length]; renderPlay(); return true; }
      if (e.key === 'ArrowUp') { ui.sel = ids[(i + ids.length - 1) % ids.length]; renderPlay(); return true; }
      if (e.key === 'Enter' || e.key === ' ') { startMode(ui.sel); return true; }
      return false;
    };
  }

  function modeKey(i) { return String((i + 1) % 10); }   // 1–9, then 0

  // ---------- Custom ----------

  function customPanel() {
    var c = data.settings.custom || G.modeSettings('P3'), r = c.ranges;
    function n(id, v, what) {
      return '<input type="number" min="0" max="9999" id="' + id + '" name="' + id + '" autocomplete="off" value="' + v + '" aria-label="' + what + '">';
    }
    var h = ['<form class="panel" id="custom" novalidate><div class="form">'];
    h.push(frow('Operations', ['add', 'sub', 'mul', 'div'].map(function (op) {
      return '<label><input type="checkbox" name="op" value="' + op + '"' + (c.ops.indexOf(op) >= 0 ? ' checked' : '') + '>' + OP_NAME[op] + '</label>';
    }).join('')));
    h.push(frow('Addition', '(' + n('a1', r.add.a[0], 'First number, from') + ' to ' + n('a2', r.add.a[1], 'First number, to') + ') + (' +
      n('a3', r.add.b[0], 'Second number, from') + ' to ' + n('a4', r.add.b[1], 'Second number, to') + ')', 'Subtraction uses the same numbers in reverse.'));
    h.push(frow('Multiplication', '(' + n('m1', r.mul.a[0], 'First factor, from') + ' to ' + n('m2', r.mul.a[1], 'First factor, to') + ') × (' +
      n('m3', r.mul.b[0], 'Second factor, from') + ' to ' + n('m4', r.mul.b[1], 'Second factor, to') + ')', 'Division uses the same numbers in reverse.'));
    h.push(frow('Length', '<select id="dur" name="duration">' + [30, 60, 120, 300].map(function (d) {
      return '<option value="' + d + '"' + (c.duration === d ? ' selected' : '') + '>' + d + ' seconds</option>';
    }).join('') + '</select>', null, 'dur'));
    h.push(frow('Presets', '<input id="pname" name="preset-name" autocomplete="off" placeholder="Mixed hard…" style="width:11em" aria-label="Preset name">' +
      '<button type="button" id="psave">Save as preset</button>' +
      data.presets.map(function (p, i) {
        return '<span><button type="button" class="pload" data-i="' + i + '">' + esc(p.name) + '</button> <button type="button" class="link pdel" data-i="' + i +
          '" aria-label="Delete preset ' + esc(p.name) + '">×</button></span>';
      }).join(''), 'Load a preset with its button; × deletes it.'));
    h.push('</div><p class="err" id="custom-err" aria-live="polite">' + (ui.customError ? esc(ui.customError.message) : '') + '</p>');
    h.push('<div class="row"><button type="submit" class="primary">Start custom round</button></div></form>');
    return h.join('');
  }

  function fieldError(message, field) { var e = new Error(message); e.field = field; return e; }

  function readCustom() {
    function v(id) { return parseInt($('#' + id).value, 10); }
    var ops = $$('input[name="op"]:checked').map(function (x) { return x.value; });
    var ids = ['a1', 'a2', 'a3', 'a4', 'm1', 'm2', 'm3', 'm4'], vals = ids.map(v);
    if (!ops.length) throw fieldError('Choose at least one operation.', null);
    for (var i = 0; i < vals.length; i++) if (isNaN(vals[i]) || vals[i] < 0) throw fieldError('Use whole numbers of 0 or more in every range.', ids[i]);
    for (i = 0; i < 8; i += 2) if (vals[i] > vals[i + 1]) throw fieldError('Each range needs its first number to be the smaller one.', ids[i]);
    if (ops.indexOf('div') >= 0 && vals[4] === 0) throw fieldError('For division, start the first factor at 1 or more.', 'm1');
    return {
      ops: ops, duration: parseInt($('#dur').value, 10),
      ranges: { add: { a: [vals[0], vals[1]], b: [vals[2], vals[3]] }, mul: { a: [vals[4], vals[5]], b: [vals[6], vals[7]] } }
    };
  }

  // Show a custom-form error inline and put focus on the field to fix.
  function showCustomError(err) {
    ui.customError = err; renderPlay();
    var f = err.field ? $('#' + err.field) : $('input[name="op"]');
    if (f) f.focus();
  }

  function submitCustom() {
    try { ui.customError = null; playCustom(readCustom()); }
    catch (err) { showCustomError(err); }
  }

  function bindCustom() {
    $('#custom').addEventListener('submit', function (e) { e.preventDefault(); submitCustom(); });
    $('#psave').addEventListener('click', function () {
      var name = $('#pname').value.trim();
      if (!name) { showCustomError(fieldError('Name the preset first.', 'pname')); return; }
      try {
        var s = readCustom();
        data.presets = data.presets.filter(function (p) { return p.name !== name; });
        data.presets.push({ name: name, settings: s });
        data.settings.custom = s; ui.customError = null; save(); renderPlay();
        announce('Preset ' + name + ' saved.');
      } catch (err) { showCustomError(err); }
    });
    $$('.pload').forEach(function (b) {
      b.addEventListener('click', function () { data.settings.custom = data.presets[+b.getAttribute('data-i')].settings; save(); renderPlay(); });
    });
    $$('.pdel').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = data.presets[+b.getAttribute('data-i')];
        if (confirm('Delete the preset “' + p.name + '”?')) { data.presets.splice(+b.getAttribute('data-i'), 1); save(); renderPlay(); }
      });
    });
  }

  // ---------- Drill ----------

  function renderDrill() {
    var targets = S.drillTargets(S.factStats(data.rounds)), lines = S.weakLines(targets, 10);
    var nMistakes = S.mistakes(data.rounds).length;
    var h = [pageHead('Weak-fact drill', 'Read the list once, then play 60 seconds. About 70% of the questions come from these facts, the rest are normal Foundations questions.',
      '<button type="button" id="go" class="primary">Start the drill <kbd>Enter</kbd></button>' +
      '<button type="button" id="mis"' + (nMistakes ? '' : ' disabled') + '>Replay mistakes <kbd>M</kbd></button>')];
    var body;
    if (lines.length) {
      body = '<p class="sec-intro">Slowest first, with your median time.</p><ol class="weak">' + lines.map(function (l) {
        return '<li><span class="f">' + esc(l.label) + '</span><span class="m">' + sec(l.ms) + ', ' + l.status + '</span></li>';
      }).join('') + '</ol>';
    } else {
      body = '<p class="mid">No weak facts yet. Play a few Foundations or Speed rounds and they will show up here. Until then the drill plays normal Foundations.</p>';
    }
    h.push(section('Your weak facts', body));
    h.push(section('Mistakes', '<p class="mid">' + (nMistakes
      ? 'You have ' + plural(nMistakes, 'question') + ' answered wrong or stalled on (over 3 times your usual time for that operation) in your last 3 days. Replay mistakes plays a round with only those.'
      : 'No wrong or slow answers in your last 3 days, so there is nothing to replay.') + '</p>'));
    main.innerHTML = h.join('');
    $('#go').addEventListener('click', playWeakDrill);
    $('#mis').addEventListener('click', playMistakes);
    K.screenKeys = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { playWeakDrill(); return true; }
      if (e.key === 'm' || e.key === 'M') { playMistakes(); return true; }
      return false;
    };
  }

  K.baseOpts = baseOpts;
  K.launchZetamac = launchZetamac;
  K.playWeightedTables = playWeightedTables;
  K.playDrill = playDrill;
  K.playCoach = playCoach;
  K.coachNext = coachNext;
  K.playPool = playPool;
  K.playMistakes = playMistakes;
  K.playInterview = playInterview;
  K.playMatrix = playMatrix;
  K.renderPlay = renderPlay;
  K.renderDrill = renderDrill;
  AT.UI.addScreen('play', renderPlay);
  AT.UI.addScreen('drill', renderDrill);
})();
