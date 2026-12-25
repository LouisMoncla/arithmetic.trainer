/*
 * review-ui.js — Review: the facts heatmap and list.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit, ui = K.ui;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var esc = K.esc, $ = K.$, $$ = K.$$, announce = K.announce, sec = K.sec, label = K.label, plural = K.plural, pageHead = K.pageHead, section = K.section, facts = K.facts, keys = K.keys, setHash = K.setHash;
  function playWeightedTables() { return K.playWeightedTables.apply(null, arguments); }
  function playMistakes() { return K.playMistakes.apply(null, arguments); }

  // ---------- Review ----------

  var TREND = { faster: '↓ faster', slower: '↑ slower', flat: '→ steady' };
  var HEAT_VIEWS = [['both', 'Combined'], ['mul', 'Multiplication'], ['div', 'Division']];

  function renderReview() {
    var fs = S.factStats(data.rounds), byKey = {}, cells = S.tableCells(data.rounds);
    fs.forEach(function (f) { byKey[f.key] = f; });
    // Chance of each fact in weighted tables, summed per view.
    var chMul = {}, chDiv = {};
    S.tableWeights(cells).forEach(function (w) {
      var k = w.cell.slice(4);
      if (w.q.op === 'mul') chMul[k] = (chMul[k] || 0) + w.share; else chDiv[k] = w.share;
    });
    var view = ui.heatView || 'both';
    var nMistakes = S.mistakes(data.rounds).length;
    var h = [pageHead('Facts', 'Every fact you have practised and how fast you are on it. <a class="back" href="#stats">← Overview</a> <kbd>Esc</kbd>',
      '<button type="button" id="mis"' + (nMistakes ? '' : ' disabled title="No wrong or slow answers in your last 3 days"') + '>Replay mistakes <kbd>M</kbd></button>')];

    // One grid cell for the current view: { e: stats or undefined, label, chance, status }.
    function cellAt(r, c) {
      var pk = Math.min(r, c) + 'x' + Math.max(r, c);
      if (view === 'div') return { e: cells.div[r + '/' + c], label: r * c + ' ÷ ' + r + ' = ' + c, chance: chDiv[r + '/' + c] };
      if (view === 'mul') return { e: cells.mul[pk], label: r + ' × ' + c + ' = ' + r * c, chance: chMul[pk] };
      var s = Math.min(r, c), l = Math.max(r, c);
      var both = chMul[pk] + chDiv[s + '/' + l] + (s === l ? 0 : chDiv[l + '/' + s]);
      var f = byKey[pk];
      return { e: f, label: r + ' × ' + c + ' = ' + r * c + ', × and ÷ together', chance: both, status: f && f.status };
    }

    // Heatmap of the tables grid, shaded by median time (white = fast, black = slow).
    var meds = [], a, b, x;
    for (a = 2; a <= 12; a++) for (b = 2; b <= 12; b++) { x = cellAt(a, b); if (x.e) meds.push(x.e.medianTime); }
    var lo = meds.length ? Math.min.apply(null, meds) : 0, hi = meds.length ? Math.max.apply(null, meds) : 1;
    if (hi - lo < 500) hi = lo + 500;
    var g = [meds.length ? '' : '<p class="sec-intro heat-cap">Play a Tables round: each fact you answer fills its cell.</p>',
      view === 'div' ? '<p class="small heat-cap">Rows: the number you divide by. Columns: the answer.</p>' : '',
      '<div class="heat" id="heat" role="group" aria-label="Tables heatmap" data-testid="review-heatmap"><div class="hd" aria-hidden="true">' + (view === 'div' ? '÷' : '×') + '</div>'];
    for (b = 2; b <= 12; b++) g.push('<div class="hd" aria-hidden="true">' + b + '</div>');
    var first = true;
    for (a = 2; a <= 12; a++) {
      g.push('<div class="hd" aria-hidden="true">' + a + '</div>');
      for (b = 2; b <= 12; b++) {
        x = cellAt(a, b);
        var e = x.e;
        var parts = [x.label].concat(e ? ['median ' + sec(e.medianTime), plural(e.attempts, 'attempt'), Math.round(e.wrongRate * 100) + '% wrong']
          .concat(x.status ? [x.status] : []) : ['no data yet'])
          .concat(['weighted tables picks it ' + x.chance.toFixed(1) + '% of the time']);
        g.push('<button type="button" class="cell' + (e ? '' : ' empty') + '" tabindex="' + (first ? 0 : -1) + '" data-r="' + a + '" data-c="' + b +
          '" data-testid="heatmap-cell-' + view + '-' + a + '-' + b + '" aria-label="' + esc(parts.join(', ')) + '" data-txt="' + esc(parts.join('\n')) + '">' +
          (e ? '<span style="opacity:' + ((e.medianTime - lo) / (hi - lo)).toFixed(3) + '"></span>' : '') + '</button>');
        first = false;
      }
    }
    g.push('</div>');
    var scale = '<div class="scale" aria-hidden="true">' + [0, 0.25, 0.5, 0.75, 1].map(function (t) { return '<span><i style="opacity:' + t + '"></i></span>'; }).join('') + '</div>' +
      '<p class="small">' + (meds.length ? 'White is fast (' + sec(lo) + '), black is slow (' + sec(hi) + ').' : 'White is fast, black is slow.') + ' A dot means no data yet.</p>';
    var side = '<div class="heat-side"><p class="heat-read" id="heat-read" aria-hidden="true">Hover or focus a cell to see its numbers.\nArrow keys move between cells.</p>' + scale +
      '<div class="row"><button type="button" id="wtables" class="primary">Play weighted tables <kbd>W</kbd></button></div>' +
      '<p class="small">60 seconds of tables where your slow × and ÷ facts come up more often, each direction of a division on its own. ' +
      'Facts with no data count as slow until you have seen them.</p></div>';
    var seg = '<span class="seg" role="group" aria-label="Heatmap view">' + HEAT_VIEWS.map(function (v) {
      return '<button type="button" class="hv' + (v[0] === view ? ' on' : '') + '" data-view="' + v[0] + '" aria-pressed="' + (v[0] === view) + '">' + v[1] + '</button>';
    }).join('') + '</span>';
    h.push(section('Tables heatmap', '<div class="heat-wrap"><div>' + g.join('') + '</div>' + side + '</div>', seg));

    // Fact table.
    var rows = fs.filter(function (f) { return ui.filter === 'all' || f.cat === ui.filter; });
    var col = ui.sort.col, dir = ui.sort.dir;
    var statusRank = { weak: 0, improving: 1, ok: 2, mastered: 3 };
    rows.sort(function (x, y) {
      var vx = col === 'key' ? G.keyLabel(x.key) : col === 'status' ? statusRank[x.status] : col === 'trend' ? (x.trend || '') : x[col];
      var vy = col === 'key' ? G.keyLabel(y.key) : col === 'status' ? statusRank[y.status] : col === 'trend' ? (y.trend || '') : y[col];
      return (vx < vy ? -1 : vx > vy ? 1 : 0) * dir;
    });
    var tools = '<div class="row"><label for="filter">Operation</label><select id="filter" name="filter">' +
      [['all', 'All'], ['muldiv', '× and ÷'], ['add', '+'], ['sub', '−'], ['iv', 'Interview sim'], ['tr', 'Tricks']].map(function (o) {
        return '<option value="' + o[0] + '"' + (ui.filter === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select><span class="small">' + plural(rows.length, 'fact') + '. Select a column heading to sort.</span></div>';
    var cols = [['key', 'Fact', ''], ['attempts', 'Attempts', 'n'], ['medianTime', 'Median', 'n'], ['wrongRate', 'Wrong', 'n'],
      ['slowness', 'Slowness', 'n'], ['status', 'Status', ''], ['trend', 'Trend', '']];
    var t = ['<div class="tbl-scroll"><table data-testid="review-facts"><tr>' + cols.map(function (c) {
      var sorted = col === c[0];
      return '<th scope="col" class="' + c[2] + '"' + (sorted ? ' aria-sort="' + (dir > 0 ? 'ascending' : 'descending') + '"' : '') +
        '><button type="button" class="link sort" data-col="' + c[0] + '">' + c[1] + (sorted ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</button></th>';
    }).join('') + '</tr>'];
    if (!rows.length) t.push('<tr><td colspan="7" class="mid">No per-question data yet. Play a round and your facts appear here.</td></tr>');
    rows.forEach(function (f) {
      t.push('<tr class="cv"><td class="num">' + esc(G.keyLabel(f.key)) + '</td><td class="n">' + f.attempts + '</td><td class="n">' + sec(f.medianTime) +
        '</td><td class="n">' + Math.round(f.wrongRate * 100) + '%</td><td class="n">' + f.slowness.toFixed(2) + '</td><td>' +
        (f.status === 'weak' ? '<b>weak</b>' + (f.froze ? ' <span class="mid">after a freeze</span>' : '') : f.status) + '</td><td>' + (TREND[f.trend] || '') + '</td></tr>');
    });
    t.push('</table></div>');
    h.push(section('All facts', tools + t.join('')));
    main.innerHTML = h.join('');

    var read = $('#heat-read');
    $$('.cell').forEach(function (c) {
      function show() { read.textContent = c.getAttribute('data-txt'); }
      c.addEventListener('mouseenter', show); c.addEventListener('focus', show);
      c.addEventListener('keydown', function (e) {
        var d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        var r = Math.min(12, Math.max(2, +c.getAttribute('data-r') + d[0])), cc = Math.min(12, Math.max(2, +c.getAttribute('data-c') + d[1]));
        var next = $('.cell[data-r="' + r + '"][data-c="' + cc + '"]');
        c.tabIndex = -1; next.tabIndex = 0; next.focus();
      });
    });
    $('#filter').addEventListener('change', function () { ui.filter = this.value; renderReview(); $('#filter').focus(); });
    $$('.sort').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-col');
        if (ui.sort.col === c) ui.sort.dir *= -1; else ui.sort = { col: c, dir: c === 'key' || c === 'status' ? 1 : -1 };
        renderReview();
        var again = $('.sort[data-col="' + c + '"]'); if (again) again.focus();
      });
    });
    $('#mis').addEventListener('click', playMistakes);
    $('#wtables').addEventListener('click', function () { playWeightedTables(); });
    // The view lives in the URL (#review/div) so it can be linked and survives a reload.
    function viewHash(v) { setHash('stats', v === 'both' ? 'facts' : 'facts/' + v); }
    function setView(v) {
      ui.heatView = v; viewHash(v); renderReview();
      var bt = $('.hv[data-view="' + v + '"]'); if (bt) bt.focus();
    }
    $$('.hv').forEach(function (bt) { bt.addEventListener('click', function () { setView(bt.getAttribute('data-view')); }); });
    K.screenKeys = function (e) {
      if (e.key === 'Escape') { K.go('stats'); return true; }
      if (e.key === 'm' || e.key === 'M') { playMistakes(); return true; }
      if (e.key === 'w' || e.key === 'W') { playWeightedTables(); return true; }
      if (e.key === 'v' || e.key === 'V') {
        var ids = HEAT_VIEWS.map(function (v) { return v[0]; });
        var v = ids[(ids.indexOf(ui.heatView || 'both') + 1) % ids.length];
        ui.heatView = v; viewHash(v); renderReview();
        announce(HEAT_VIEWS[ids.indexOf(v)][1] + ' view');
        return true;
      }
      return false;
    };
  }

  K.renderReview = renderReview;
})();
