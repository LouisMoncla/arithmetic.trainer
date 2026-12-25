/*
 * learn-ui.js — Learn: the list, lessons, fractions by heart, the Matrices page.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit, ui = K.ui;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var esc = K.esc, $ = K.$, $$ = K.$$, save = K.save, todayKey = K.todayKey, sec = K.sec, f1 = K.f1, label = K.label, seed = K.seed, plural = K.plural, pageHead = K.pageHead, section = K.section, stats = K.stats, facts = K.facts, keys = K.keys, frow = K.frow, go = K.go, route = K.route, pct = K.pct;
  function launchZetamac() { return K.launchZetamac.apply(null, arguments); }
  function playMatrix() { return K.playMatrix.apply(null, arguments); }
  function endKeys() { return K.endKeys.apply(null, arguments); }
  function endButtons() { return K.endButtons.apply(null, arguments); }
  function bindEndButtons() { return K.bindEndButtons.apply(null, arguments); }
  function endHead() { return K.endHead.apply(null, arguments); }

  // ---------- Learn: one lesson per trick, untimed practice, then a timed round ----------

  var PRACTICE_COUNT = 10;

  // The trick's fact (key "tr-<type>") from the weak-fact engine, by type.
  function trickFacts() {
    var out = {};
    S.factStats(data.rounds).forEach(function (f) { if (f.cat === 'tr') out[f.key.slice(3)] = f; });
    return out;
  }
  function trickStatus(f) {
    if (!f) return 'Not started';
    return { weak: 'Weak', improving: 'Improving', mastered: 'Mastered', ok: 'Practised' }[f.status] || f.status;
  }

  // ---------- Matrices ----------

  // Last-used options, read with defaults (older saves have none; no migration needed).
  // set: 'N' | 'Z'; max: 9 | 12 | 'custom'; customLo / customHi: the custom range; duration: 60 | 120.
  function matrixSettings() {
    var m = data.settings.matrix || {};
    return {
      set: m.set === 'N' ? 'N' : 'Z',
      max: m.max === 12 || m.max === 'custom' ? m.max : 9,
      customLo: typeof m.customLo === 'number' ? m.customLo : -9,
      customHi: typeof m.customHi === 'number' ? m.customHi : 9,
      duration: m.duration === 120 ? 120 : 60
    };
  }
  function validRange(lo, hi) { return Number.isInteger(lo) && Number.isInteger(hi) && lo >= -99 && hi <= 99 && lo < hi; }
  // What a round stores and plays: the entry range and the length.
  function matrixRun(s) {
    var custom = s.max === 'custom';
    return { lo: custom ? s.customLo : (s.set === 'Z' ? -s.max : 0), hi: custom ? s.customHi : s.max, duration: s.duration, custom: custom };
  }

  function renderMatrices() {
    var s = matrixSettings(), run = matrixRun(s), mode = S.effMode({ mode: 'MATRIX', settings: run }), today = todayKey();
    var custom = s.max === 'custom', ok = validRange(run.lo, run.hi), z = s.set === 'Z';
    // Segmented toggle: one group of joined buttons, the chosen one filled.
    function seg(key, name, opts) {
      return '<div class="seg" role="group" aria-label="' + name + '">' + opts.map(function (o) {
        var on = s[key] === o[0];
        return '<button type="button" data-mx="' + key + '" data-v="' + o[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') +
          ' data-testid="matrix-' + key + '-' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }
    function numIn(id, lbl, v) {
      return '<label class="field" for="' + id + '">' + lbl + '<input type="number" id="' + id + '" name="' + id + '" min="-99" max="99" step="1" ' +
        'autocomplete="off" value="' + v + '" data-testid="matrix-' + id + '"></label>';
    }
    var h = [pageHead('Matrices', 'Multiply two 2 × 2 matrices: type the four entries of A × B, row by row.')];
    // Range labels follow the entry set (0 to 9, or −9 to 9). Custom: your own From and To; the range then says it all.
    h.push('<div class="form">' +
      (custom ? '' : frow('Entries', seg('set', 'Entries', [['Z', 'ℤ, integers'], ['N', 'ℕ, natural numbers']]))) +
      frow('Range', seg('max', 'Range', [[9, (z ? '−9' : '0') + ' to 9'], [12, (z ? '−12' : '0') + ' to 12'], ['custom', 'Custom']]) +
        (custom ? '<div class="inline-form mx-custom">' + numIn('mx-lo', 'From', s.customLo) + numIn('mx-hi', 'To', s.customHi) + '</div>' +
          '<p class="err" id="mx-err" aria-live="polite">' + (ok ? '' : 'Choose From below To, both between −99 and 99.') + '</p>' : '')) +
      frow('Length', seg('duration', 'Length', [[60, '60 seconds'], [120, '120 seconds']])) + '</div>');
    h.push('<div class="row mx-start"><button type="button" class="primary hero-start" id="mx-start" data-testid="matrix-start-button"' + (ok ? '' : ' disabled') +
      '>Start matrices <kbd>Enter</kbd></button></div>');
    h.push(keys([['Space', 'next entry'], ['← → ↑ ↓', 'move between entries'], ['Enter', 'show wrong entries'], ['Tab', 'skip'], ['Esc', 'stop']]));
    h.push('<p class="sec-intro">Each entry is a row of A times a column of B. The next matrix comes as soon as all four entries are right.</p>');

    var ss = ok ? S.sessionsForMode(data.rounds, mode) : [], todayS = ss.filter(function (d) { return d.day === today; })[0];
    var scores = []; ss.forEach(function (d) { scores = scores.concat(d.scores); });
    var last7 = ss.slice(-7).map(function (d) { return d.stats.avg; });
    h.push(section('Your rounds', scores.length ? stats([
      { label: 'Today', value: todayS ? f1(todayS.stats.avg) : '–', note: todayS ? 'Average of ' + plural(todayS.scores.length, 'round') : 'No rounds yet today', key: 'mx-today' },
      { label: 'Best', value: String(Math.max.apply(null, scores)), note: 'Of ' + plural(scores.length, 'round'), key: 'mx-best' },
      { label: 'Average', value: f1(S.mean(last7)), note: 'Last ' + plural(last7.length, 'day') + ' played', key: 'mx-avg' },
      { label: 'Days played', value: String(ss.length), key: 'mx-days' }
    ]) : '<p class="mid">No rounds yet with these options. Press Enter and play one.</p>', ok ? esc(label(mode)) : null, 'matrix-rounds'));
    main.innerHTML = h.join('');

    function store(next) { data.settings.matrix = next; save(); }
    $$('[data-mx]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-mx'), v = b.getAttribute('data-v'), next = matrixSettings();
        next[k] = k === 'set' || v === 'custom' ? v : Number(v);
        store(next);
        renderMatrices();
        var again = $('[data-mx="' + k + '"][data-v="' + v + '"]'); if (again) again.focus();
      });
    });
    // Custom range: saved on each change, the page redrawn so the button, error and "Your rounds" follow.
    ['mx-lo', 'mx-hi'].forEach(function (id) {
      var el = $('#' + id); if (!el) return;
      el.addEventListener('change', function () {
        var next = matrixSettings(), v = el.value === '' ? NaN : Number(el.value);
        next[id === 'mx-lo' ? 'customLo' : 'customHi'] = v;
        store(next);
        renderMatrices();
        var back = $('#' + id); if (back) back.focus();
      });
    });
    function startIfValid() { var r = matrixRun(matrixSettings()); if (validRange(r.lo, r.hi)) playMatrix(r); }
    $('#mx-start').addEventListener('click', startIfValid);
    K.screenKeys = function (e) {
      if (e.key === 'Enter') { startIfValid(); return true; }
      return false;
    };
  }
  function renderLearn() {
    if (ui.lesson === 'taylor' && AT.TaylorUI) return AT.TaylorUI.render();
    if (ui.lesson === 'linalg' && AT.LinalgUI) return AT.LinalgUI.render();
    if (ui.lesson && AT.Decks && AT.Decks.get(ui.lesson) && AT.DeckUI) return AT.DeckUI.render();   // a Learn deck: Probability, Series, Trigonometry…
    if (ui.lesson === 'fractions') return renderFractions();
    if (ui.lesson && AT.Lessons.LESSONS[ui.lesson]) return renderLesson(ui.lesson);
    var names = G.trickNames(), tf = trickFacts();
    var h = [pageHead('Learn', 'Play the trick modes, or open a lesson: read the rule, practise without a clock, then play a timed round.')];
    var row = function (attrs, key, name, desc) {
      return '<li><' + attrs + '><span class="k">' + key + '</span><span class="nm">' + name + '</span><span class="ds">' + desc + '</span><span class="tag"></span></';
    };
    h.push(section('Play the tricks', '<ol class="modes" data-testid="learn-play">' + [
      ['SQUARES', '1', 'Squares', '11² to 30², and squares near 50 and 100'],
      ['PERCENT', '2', '% and fractions', 'Percentages, fractions and decimals'],
      ['TRICKS', '3', 'Mixed tricks', '× 11, × 25, near 100, squares'],
      ['COMBI', 'K', 'Combinatorics', 'n! and n choose k, n up to 10']
    ].map(function (m) {
      return row('button type="button" class="mode" data-mode="' + m[0] + '" data-testid="learn-play-' + m[0] + '"', m[1], m[2], m[3]) + 'button></li>';
    }).join('') + row('a class="mode" href="#matrices" data-testid="learn-matrices"', 'X', 'Matrices', '2 × 2 matrix products') + 'a></li></ol>'));
    AT.Lessons.GROUPS.forEach(function (g) {
      h.push(section(g.name, '<ol class="modes">' + g.types.map(function (t) {
        var f = tf[t];
        return '<li><a class="mode lesson" href="#learn/' + t + '" data-testid="learn-lesson-' + t + '">' +
          '<span class="nm">' + esc(names[t]) + '</span><span class="ds num">' + esc(AT.Lessons.LESSONS[t].short) + '</span>' +
          '<span class="tag">' + esc(trickStatus(f)) + (f ? ', ' + sec(f.medianTime) : '') + '</span></a></li>';
      }).join('') + '</ol>'));
    });
    var hc = S.fractionCells(data.rounds), hSeen = hc.filter(function (c) { return c.f; }).length;
    var hSlow = hc.filter(function (c) { return c.slow; }).length, HT = AT.Lessons.HEART;
    h.push(section(HT.name, '<ol class="modes"><li><a class="mode lesson" href="#learn/fractions" data-testid="learn-lesson-fractions">' +
      '<span class="nm">All ' + hc.length + ' pairs</span><span class="ds num">' + esc(HT.short) + '</span>' +
      '<span class="tag">' + (hSeen ? hSeen + ' of ' + hc.length + ' seen' + (hSlow ? ', ' + hSlow + ' slow' : '') : 'Not started') + '</span></a></li></ol>'));
    // Calculus: the Taylor expansions lesson (taylor.js, taylor-ui.js)
    var TY = AT.Taylor, tyStates = TY.states(data.rounds, S.factStats(data.rounds), S.dayKey), tyN = TY.LIB.length;
    var tyM = TY.LIB.filter(function (e) { return tyStates[e.key] === 'mastered'; }).length, tySeen = TY.LIB.filter(function (e) { return tyStates[e.key] !== 'unseen'; }).length;
    h.push(section('Calculus', '<ol class="modes"><li><a class="mode lesson" href="#learn/taylor" data-testid="learn-lesson-taylor">' +
      '<span class="nm">Taylor expansions</span><span class="ds">sin x = x − x³/6 + o(x⁴): ' + tyN + ' expansions, 6 choices each</span>' +
      '<span class="tag">' + (tySeen ? tyM + ' of ' + tyN + ' mastered' : 'Not started') + '</span></a></li></ol>'));
    // Linear algebra: the matrix reflexes (linalg.js, linalg-ui.js)
    var laSt = AT.Linalg.stats(data.rounds);
    h.push(section('Linear algebra', '<ol class="modes"><li><a class="mode lesson" href="#learn/linalg" data-testid="learn-lesson-linalg">' +
      '<span class="nm">Matrix reflexes</span><span class="ds">eigenvalues from tr and det, rank, kernel, diagonalisability: ' + AT.Linalg.IDS.length + ' timed drills</span>' +
      '<span class="tag">' + (laSt.n ? laSt.n + ' answered, ' + pct(laSt.right / laSt.n) + ' right' : 'Not started') + '</span></a></li></ol>'));
    // The Learn decks (decks.js, deck-ui.js), one section each, in registration order: Probability, then Analysis…
    // A deck with no valid card is hidden; the count follows the scope chosen on the deck's page.
    AT.Decks.sections().forEach(function (sec) {
      h.push(section(sec.name, '<ol class="modes">' + sec.decks.map(function (d) {
        var D = AT.Decks.api(d), b = D.bank(), s = D.settings(AT.Decks.getSettings(data, d)), stt = D.stats(b.cards, data.rounds, S.dayKey), inS = D.inScope(b.cards, s);
        var m = inS.filter(function (c) { return stt[c.id].state === 'mastered'; }).length, seen = inS.filter(function (c) { return stt[c.id].n > 0; }).length;
        var ds = (d.blurb ? d.blurb + ': ' : '') + inS.length + ' cards' + (d.scopes ? ', ' + d.noun.toLowerCase() + 's 1–' + s.scope : '');
        return '<li><a class="mode lesson" href="#learn/' + d.id + '" data-testid="learn-lesson-' + d.id + '"><span class="nm">' + esc(d.title) + '</span><span class="ds">' + esc(ds) + '</span>' +
          '<span class="tag">' + (seen ? m + ' of ' + inS.length + ' mastered' : 'Not started') + '</span></a></li>';
      }).join('') + '</ol>'));
    });
    h.push(keys([['↑ ↓', 'move'], ['Enter', 'open a lesson'], ['N', 'back here from a lesson']]));
    main.innerHTML = h.join('');
    $$('button.mode[data-mode]').forEach(function (b) { b.addEventListener('click', function () { K.playStandard(b.getAttribute('data-mode')); }); });
    K.screenKeys = function (e) {
      var trick = { 1: 'SQUARES', 2: 'PERCENT', 3: 'TRICKS', k: 'COMBI', K: 'COMBI' }[e.key];
      if (trick) { K.playStandard(trick); return true; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return false;
      var links = $$('a.lesson'), i = links.indexOf(document.activeElement);
      var j = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length;
      links[j].focus();
      return true;
    };
  }

  // Three different questions of this trick, each with its worked shortcut.
  function examples(type) {
    var rng = G.mulberry32(seed()), out = [], seen = {};
    var opts = type === 'sqmem' ? { sq: practiceRange() } : null;
    for (var i = 0; i < 50 && out.length < 3; i++) {
      var q = G.trickQuestion(type, rng, opts);
      if (!seen[q.shown]) { seen[q.shown] = 1; out.push(q); }
    }
    return out;
  }

  function answerText(q) { return q.answerText || String(q.answer); }

  function renderLesson(type) {
    var lesson = AT.Lessons.LESSONS[type], name = G.trickNames()[type], f = trickFacts()[type];
    var timed = data.rounds.filter(function (r) { return S.effMode(r) === 'LEARN-' + type; });
    var group = AT.Lessons.GROUPS.filter(function (g) { return g.types.indexOf(type) >= 0; })[0];
    var h = [pageHead(name, '<a href="#learn">Learn</a>, ' + esc(group.name.toLowerCase()),
      '<button type="button" id="practise" class="primary" data-testid="learn-practise-button">Practise <kbd>Enter</kbd></button>' +
      '<button type="button" id="timed" data-testid="learn-timed-button">Timed round <kbd>F</kbd></button>', 'learn-title')];
    if (type === 'sqmem') h.push(squaresRangeForm());
    h.push(section('The rule', '<p class="lesson-rule">' + esc(lesson.rule) + '</p><p class="mid">Why it works: ' + esc(lesson.why) + '</p>'));
    h.push(section('Worked examples', '<table class="compact" data-testid="learn-examples"><tr><th scope="col">Question</th><th scope="col">How to think it</th></tr>' +
      examples(type).map(function (q) {
        return '<tr><td class="num">' + esc(q.shown) + ' = ' + esc(answerText(q)) + '</td><td>' + esc(G.trickAdvice(q)) + '</td></tr>';
      }).join('') + '</table>'));
    var best = timed.length ? Math.max.apply(null, timed.map(function (r) { return r.score; })) : null;
    h.push(section('Your numbers', f || timed.length ? facts([
      ['Status', trickStatus(f)], ['Questions', f ? String(f.attempts) : '0'], ['Median time', f ? sec(f.medianTime) : '–'],
      ['Timed rounds', String(timed.length)], ['Best timed round', best === null ? '–' : String(best)]
    ]) : '<p class="mid">Nothing yet. Practise first: ' + PRACTICE_COUNT + ' questions, no clock, and the method appears whenever you miss or press Tab.</p>'));
    h.push(keys([['Enter', 'practise'], ['F', 'timed round'], ['N', 'all lessons']]));
    main.innerHTML = h.join('');
    if (type === 'sqmem') bindSquaresRange();
    $('#practise').addEventListener('click', function () { playPractice(type); });
    $('#timed').addEventListener('click', function () { playLearnRound(type); });
    K.screenKeys = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { playPractice(type); return true; }
      if (e.key === 'f' || e.key === 'F') { playLearnRound(type); return true; }
      return false;
    };
  }

  // Fractions by heart: the rule, every pair in a grid (inverted = slow, grey = not seen yet), your numbers.
  var HEART_DENS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 20, 25];

  function renderFractions() {
    var HT = AT.Lessons.HEART, cells = S.fractionCells(data.rounds), by = {};
    cells.forEach(function (c) { by[c.n + '/' + c.d] = c; });
    var timed = data.rounds.filter(function (r) { return S.effMode(r) === 'LEARN-fractions'; });
    var seen = cells.filter(function (c) { return c.f; }), slow = cells.filter(function (c) { return c.slow; });
    var h = [pageHead(HT.name, '<a href="#learn">Learn</a>',
      '<button type="button" id="practise" class="primary" data-testid="learn-practise-button">Practise <kbd>Enter</kbd></button>' +
      '<button type="button" id="timed" data-testid="learn-timed-button">Timed round <kbd>F</kbd></button>', 'learn-title')];
    h.push(section('The rule', '<p class="lesson-rule">' + esc(HT.rule) + '</p><p class="mid">' + esc(HT.why) + '</p>'));
    var g = ['<div class="tbl-scroll"><table class="fgrid" data-testid="fraction-grid"><tr><th scope="col"><span class="sr-only">Denominator</span></th>'];
    for (var n = 1; n <= 11; n++) g.push('<th scope="col">' + n + '</th>');
    g.push('</tr>');
    HEART_DENS.forEach(function (d) {
      g.push('<tr><th scope="row">' + d + '</th>');
      for (var n = 1; n <= 11; n++) {
        var c = by[n + '/' + d];
        if (!c) { g.push('<td></td>'); continue; }
        var hd = G.heartDecimal(n, d), dec = hd.text + (hd.repeating ? '…' : '');
        var note = c.f ? plural(c.f.attempts, 'answer') + ', median ' + sec(c.f.medianTime) + (c.slow ? ', slow' : '') : 'not seen yet';
        g.push('<td class="' + (c.slow ? 'slow' : c.f ? '' : 'un') + '" title="' + esc(n + '/' + d + ' = ' + dec + ', ' + note) + '">' +
          '<span class="fr">' + n + '/' + d + '</span><span class="dc">' + esc(dec) + '</span></td>');
      }
      g.push('</tr>');
    });
    g.push('</table></div><p class="small">Rows are denominators, columns numerators. Grey: not seen yet. Inverted: slow or often wrong, so it comes up more in practice and timed rounds. ' +
      'Hover a cell for your numbers.</p>');
    h.push(section('All ' + cells.length + ' pairs', g.join('')));
    var best = timed.length ? Math.max.apply(null, timed.map(function (r) { return r.score; })) : null;
    h.push(section('Your numbers', facts([
      ['Pairs seen', seen.length + ' of ' + cells.length], ['Slow pairs', String(slow.length)],
      ['Timed rounds', String(timed.length)], ['Best timed round', best === null ? '–' : String(best)]
    ])));
    h.push(keys([['Enter', 'practise'], ['F', 'timed round'], ['N', 'all lessons']]));
    main.innerHTML = h.join('');
    $('#practise').addEventListener('click', function () { playPractice('fractions'); });
    $('#timed').addEventListener('click', function () { playLearnRound('fractions'); });
    K.screenKeys = function (e) {
      if (e.key === 'Enter' || e.key === ' ') { playPractice('fractions'); return true; }
      if (e.key === 'f' || e.key === 'F') { playLearnRound('fractions'); return true; }
      return false;
    };
  }

  // A lesson is a trick type, or 'fractions' (fd + df, the pairs you are slow on or have not seen come up more).
  function lessonName(id) { return id === 'fractions' ? AT.Lessons.HEART.name : G.trickNames()[id]; }
  function lessonSettings(id) { return id === 'fractions' ? { types: ['fd', 'df'], lesson: 'fractions' } : { types: [id] }; }

  // ---------- Squares 11–30: your own practice range ----------
  // Practice only (never saved), so Stats and Review keep one meaning of Squares; the timed round and Play stay 11–30.

  // The saved range, 11–30 by default.
  function practiceRange() {
    var o = data.settings.learnSquares || {};
    return G.validSquares(o) ? [o.from, o.to] : [11, 30];
  }
  // What the boxes say now: { from, to }, NaN for an empty box; the saved range when the form is not on screen.
  function readSquaresRange() {
    var f = $('#learn-sq-from'), t = $('#learn-sq-to'), r = practiceRange();
    if (!f || !t) return { from: r[0], to: r[1] };
    return { from: f.value === '' ? NaN : Number(f.value), to: t.value === '' ? NaN : Number(t.value) };
  }
  function squaresRangeForm() {
    var r = practiceRange();
    function n(id, v, what) {
      return '<label class="field" for="' + id + '">' + what + '<input type="number" min="' + G.SQ_MIN + '" max="' + G.SQ_MAX + '" step="1" id="' + id +
        '" name="' + id + '" autocomplete="off" value="' + v + '" data-testid="' + id + '"></label>';
    }
    return '<form class="form" id="learn-sq-range" novalidate data-testid="learn-squares-range">' +
      frow('Practice range', '<div class="inline-form">' + n('learn-sq-from', r[0], 'From') + n('learn-sq-to', r[1], 'To') + '</div>' +
        '<p class="err" id="learn-sq-err" aria-live="polite"></p>', 'Practice only, up to ' + G.SQ_MAX + '². The timed round and Squares on Play stay 11² to 30².') +
      '<button type="submit" hidden tabindex="-1">Practise</button></form>';
  }
  // Valid changes are saved (the examples follow on the next visit); Enter in a box practises.
  function bindSquaresRange() {
    var form = $('#learn-sq-range');
    form.addEventListener('submit', function (e) { e.preventDefault(); playPractice('sqmem'); });
    $$('#learn-sq-range input').forEach(function (el) {
      el.addEventListener('change', function () {
        var o = readSquaresRange(), ok = G.validSquares(o);
        $('#learn-sq-err').textContent = ok ? '' : 'Choose From below To, both between ' + G.SQ_MIN + ' and ' + G.SQ_MAX + '.';
        if (!ok) return;
        data.settings.learnSquares = o; save();
      });
    });
  }
  function lessonGenerator(id, s) {
    var rng = G.mulberry32(seed());
    if (id !== 'fractions') return G.makeGenerator(s, rng);
    return G.makeMixedGenerator({ pool: S.fractionPool(S.fractionCells(data.rounds)), share: 1, base: { types: s.types }, rng: rng });
  }

  // Untimed, not saved: the method shows after a miss or on Tab.
  function playPractice(id) {
    var s = lessonSettings(id);
    if (id === 'sqmem') {
      var o = readSquaresRange();
      if (!G.validSquares(o)) {
        var err = $('#learn-sq-err'); if (err) err.textContent = 'Choose From below To, both between ' + G.SQ_MIN + ' and ' + G.SQ_MAX + '.';
        var f = $('#learn-sq-from'); if (f) f.focus();
        return;
      }
      data.settings.learnSquares = o; save();
      s.sq = [o.from, o.to];
    }
    Game.startPractice({
      mode: 'LEARN', settings: s, count: PRACTICE_COUNT, advice: G.trickAdvice, generator: lessonGenerator(id, s),
      onEnd: function (round) { showPracticeEnd(id, round); },
      onAbort: function () { route(); }
    });
  }

  // 60 s of one lesson, saved as mode LEARN and analysed like any round.
  function playLearnRound(id) {
    var s = lessonSettings(id); s.duration = 60;
    launchZetamac('LEARN', s, function () { return lessonGenerator(id, s); }, function () { playLearnRound(id); });
  }

  function showPracticeEnd(type, round) {
    var qs = round.questions, first = qs.filter(function (q) { return !q.wrongAttempts && !q.method; }).length;
    var helped = qs.filter(function (q) { return q.method; });
    var h = ['<div class="end">'];
    h.push('<h1 class="sr-only">Practice finished</h1>');
    var sq = round.settings && round.settings.sq, title = sq && (sq[0] !== 11 || sq[1] !== 30) ? 'Squares ' + sq[0] + '–' + sq[1] : lessonName(type);
    h.push(endHead(first, title, 'Of ' + qs.length + ' right first time, without the method'));
    h.push(endButtons([['again', 'Practise again', 'Enter'], ['f', 'Timed round', 'F'], ['n', 'All lessons', 'N']]));
    h.push('<p class="small mid end-more">Practice is not saved, so it does not change your stats.</p>');
    h.push(section(helped.length ? 'Where you needed the method' : 'No method needed',
      helped.length ? '<table class="compact" data-testid="practice-helped"><tr><th scope="col">Question</th><th scope="col">How to think it</th></tr>' + helped.map(function (q) {
        return '<tr><td class="num">' + esc(q.shown) + ' = ' + esc(answerText(q)) + '</td><td>' + esc(G.trickAdvice(q)) + '</td></tr>';
      }).join('') + '</table>' : '<p class="mid">Every answer came without the method. Try the timed round next.</p>'));
    h.push(section('Every question', '<table class="compact"><tr><th scope="col" class="n">#</th><th scope="col">Question</th><th scope="col" class="n">Time</th><th scope="col">Note</th></tr>' +
      qs.map(function (q, i) {
        return '<tr><td class="n">' + (i + 1) + '</td><td class="num">' + esc(q.shown) + ' = ' + esc(answerText(q)) + '</td><td class="n">' + sec(q.timeMs) + '</td><td class="mid">' +
          (q.method ? 'Method shown' : q.wrongAttempts ? plural(q.wrongAttempts, 'wrong attempt') : '') + '</td></tr>';
      }).join('') + '</table>'));
    h.push('</div>');
    main.innerHTML = h.join('');
    var actions = {
      again: function () { playPractice(type); },
      f: function () { playLearnRound(type); },
      n: function () { go('learn'); }
    };
    bindEndButtons(actions);
    endKeys(actions);
  }

  K.renderMatrices = renderMatrices;
  K.renderLearn = renderLearn;
  AT.UI.addScreen('learn', renderLearn);
  AT.UI.addScreen('matrices', renderMatrices);
})();
