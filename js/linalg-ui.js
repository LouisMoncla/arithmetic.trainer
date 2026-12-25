/*
 * linalg-ui.js — Learn › Matrix reflexes (#learn/linalg). Loaded after ui.js, which lends its layout kit; the questions,
 * answers, reasons and methods are in linalg.js. One drill per method of the LA2 Foundations sheet, grouped by its 11 sections.
 *
 *   Page     the 11 sections, each with "The trick" and its drill toggles; Learn (untimed), Sprint 60, Sprint 120;
 *            per drill: answered, right first try, average time; best sprint score per length.
 *   Learn    no clock. One question at a time. H shows the methods for THIS question, best first (the question then counts
 *            as helped). Every answer shows the answer, the one-line reason and the methods (open after a miss).
 *            Enter goes on, Esc finishes and saves. The weakest drills come up more often.
 *   Sprint   60 or 120 s, speed only: a right answer is taken at once and the next one comes; a wrong one shows the answer
 *            and the reason. The methods of each miss are listed on the end screen.
 * Each session is saved as one LEARN round (settings.lesson 'linalg-learn', 'linalg-sprint-60' or '-120'), questions
 * { op: 'la', drill, seed, shown, answer, given, correct, timeMs, wrongAttempts, hinted?, skipped? }; each rebuilds from (drill, seed),
 * and #learn/linalg/q/<drill>/<seed> reopens one with its answer, reason and methods.
 */
(function () {
  'use strict';
  var AT = window.AT, LA = AT.Linalg, G = AT.Generator, TeX = AT.TeX;
  var K = AT.UI.kit, esc = K.esc, $ = K.$, $$ = K.$$, S = AT.Stats;
  var sess = null, timer = null;

  function now() { return Date.now(); }
  function isLearn() { return !!sess && (sess.kind === 'learn' || sess.kind === 'chain'); }   // no clock: Learn and the exam chains
  function sg(x) { return String(x).replace('-', '−'); }

  // ---------- settings ----------

  function settings() {
    var o = K.data().settings.linalg || {};
    var drills = Array.isArray(o.drills) ? o.drills.filter(function (d) { return LA.IDS.indexOf(d) >= 0; }) : [];
    return { drills: drills.length ? drills : LA.IDS.slice(), duration: o.duration === 120 ? 120 : 60 };
  }
  function store(s) { K.data().settings.linalg = s; K.save(); }

  // ---------- drawing a matrix, the methods ----------

  function gridHtml(m) {
    var cols = m.rows[0].length;
    return '<span class="la-mx" data-testid="la-matrix-' + esc(m.name) + '"><span class="la-nm">' + esc(m.name) + ' =</span>' +
      '<span class="la-m" style="--c:' + cols + '" role="img" aria-label="' + esc(m.name) + ' = ' + esc(m.rows.map(function (r) { return r.map(sg).join(' '); }).join('; ')) + '">' +
      m.rows.map(function (r) { return r.map(function (x) { return '<span class="la-c num">' + esc(sg(x)) + '</span>'; }).join(''); }).join('') + '</span></span>';
  }
  function questionHtml(q) {
    return '<div class="la-q" data-testid="la-question" data-drill="' + q.drill + '" data-seed="' + q.seed + '"' + (q.chain ? ' data-step="' + q.chain.step + '"' : '') + '>' +
      '<p class="fq-meta">' + (q.chain ? 'Exam chain, step ' + (q.chain.step + 1) + ' of ' + q.chain.of + ': ' : '') + esc(q.name) + '</p>' +
      (q.chain && q.chain.known.length ? '<p class="la-known" data-testid="la-known"><b>So far on this matrix.</b> ' + esc(q.chain.known.join('; ')) + '</p>' : '') +
      (q.mats.length ? '<div class="la-mats">' + q.mats.map(gridHtml).join('') + '</div>' : '') +
      '<p class="fq-prompt" id="la-prompt">' + TeX.rich(q.prompt) + '</p></div>';
  }
  // The methods for this question, best one first; the first carries a tag.
  function methodsHtml(q) {
    return '<p class="la-trickline" data-testid="la-trickline"><b>The trick.</b> ' + esc(q.trick) + '</p>' +
      '<ol class="la-meth" data-testid="la-methods">' + q.methods.map(function (m, i) {
        return '<li data-testid="la-method-' + (i + 1) + '"><b>' + esc(m.name) + '</b>' + (i === 0 ? ' <span class="tag">best here</span>' : '') + ' <span class="la-how">' + esc(m.how) + '</span></li>';
      }).join('') + '</ol>';
  }
  function answerBlock(q, r) {
    if (q.kind === 'yn') {
      return '<div class="row la-yn">' + [['y', 'Yes', 'Y'], ['n', 'No', 'N']].map(function (o) {
        var cls = r ? (o[0] === q.answer ? ' right' : o[0] === r.value ? ' chosen' : '') : '';
        return '<button type="button" class="opt big' + cls + '" data-yn="' + o[0] + '" data-testid="la-' + o[1].toLowerCase() + '"' + (r ? ' disabled' : '') + '>' + o[1] + ' <kbd>' + o[2] + '</kbd></button>';
      }).join('') + '</div>';
    }
    if (q.kind === 'choice') {
      return '<ol class="fq-opts ty-opts la-opts" aria-labelledby="la-prompt">' + q.choices.map(function (c, i) {
        var cls = r ? (i === q.answer ? ' right' : i === r.value ? ' chosen' : '') : '';
        return '<li><button type="button" class="opt' + cls + '" data-opt="' + i + '" data-testid="la-option-' + (i + 1) + '"' + (r ? ' disabled' : '') + '><kbd>' + (i + 1) + '</kbd><span class="ot">' + TeX.render(c.tex, c.text) + '</span></button></li>';
      }).join('') + '</ol>';
    }
    var n = q.count;
    var hint = { nums: 'Type ' + n + ' numbers, any order, separated by a comma or a space', ordered: 'Type ' + n + ' numbers in order, separated by a space', lam: 'Type λ, or n if it is not an eigenvector', num: 'Type a number',
      poly: 'Type a polynomial in x, like x^2-7x+10 (X, products and − are fine)', rats: 'Type ' + (n > 1 ? n + ' numbers in order' : 'a number') + ', fractions like 1/2 are fine', vec: 'Type ' + n + ' numbers: any non-zero multiple is fine' }[q.kind];
    return '<div class="fq-in"><label class="sr-only" for="la-in">Answer</label><input id="la-in" class="num la-in" name="answer" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-testid="la-answer"' +
      (r ? ' readonly value="' + esc(r.given) + '"' : '') + '><span class="small mid">' + esc(hint) + '</span></div>';
  }
  function reasonHtml(q, ok, learn) {
    return '<div class="fq-result la-result" data-testid="la-result"><p class="verdict" role="status"><b>' + (ok ? 'Right.' : 'Not quite.') + '</b> ' + (ok ? 'The answer is' : 'The answer is') + ' <b class="num" data-testid="la-right">' + esc(q.answerText) + '</b>.</p>' +
      '<p class="fq-why" data-testid="la-reason">' + esc(q.reason) + '</p>' +
      (learn ? '<details class="la-methdet" data-testid="la-methods-after"' + (ok ? '' : ' open') + '><summary>Methods, best first</summary>' + methodsHtml(q) + '</details>' : '') + '</div>';
  }

  // ---------- the page ----------

  function render() {
    stop();
    sess = null;
    var p = K.parts();
    if (p[2] === 'q' && LA.IDS.indexOf(p[3]) >= 0) { renderOne(p[3], Number(p[4]) >>> 0); return; }
    if (p[2] === 'method') { renderSheet(); return; }
    var s = settings(), st = LA.stats(K.data().rounds), states = LA.states(K.data().rounds, S.dayKey), missed = LA.misses(K.data().rounds, 20), STATE = { unseen: 'not seen', weak: 'weak', learning: 'learning', mastered: 'mastered' };
    var h = [K.pageHead('Matrix reflexes', '<a href="#learn">Learn</a>, linear algebra, one drill per method of the foundations sheet. ' + (st.n ? st.n + ' answered, ' + K.pct(st.right / st.n) + ' right first try.' : 'Nothing played yet.'),
      '<button type="button" id="la-learn" class="primary" data-testid="la-learn">Learn, no clock <kbd>Enter</kbd></button>' +
      '<button type="button" id="la-chain" data-testid="la-chain">Exam chain <kbd>C</kbd></button>' +
      '<button type="button" id="la-s60" data-testid="la-start-60">Sprint 60 s <kbd>F</kbd></button>' +
      '<button type="button" id="la-s120" data-testid="la-start-120">Sprint 120 s <kbd>G</kbd></button>' +
      '<button type="button" id="la-method" data-testid="la-method">Method sheet <kbd>M</kbd></button>', 'learn-title')];
    h.push('<div class="row"><button type="button" id="la-all" data-testid="la-all">All drills on</button><button type="button" id="la-none" data-testid="la-none">Only the first</button>' +
      '<span class="small mid">Learn and the sprints draw from the drills that are on. In Learn, press H on a question to see its methods, best first.</span></div>');
    h.push('<div class="row"><button type="button" id="la-weak" data-testid="la-weak">Drill my 5 weakest <kbd>W</kbd></button>' +
      '<button type="button" id="la-replay" data-testid="la-replay"' + (missed.length ? '' : ' disabled') + '>Replay my misses (' + missed.length + ') <kbd>R</kbd></button>' +
      '<span class="small mid">Weakest = not seen, then least often right first try and slowest against the target. Misses = what you got wrong and have not answered right since.</span></div>');
    LA.SECTIONS.forEach(function (sec) {
      h.push(K.section(sec.n + '. ' + sec.title, '<div class="la-trick" data-testid="la-trick-' + sec.n + '"><b>The trick</b><ul>' + sec.trick.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="seg la-drills" role="group" aria-label="Drills of section ' + sec.n + '">' + sec.drills.map(function (d) {
          var on = s.drills.indexOf(d) >= 0;
          return '<button type="button" data-la-drill="' + d + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + ' data-testid="la-drill-' + d + '" title="' + esc(LA.TRICK[d]) + '">' + esc(LA.NAME[d]) + '</button>';
        }).join('') + '</div>', null, 'la-section-' + sec.n));
    });
    h.push(K.stats([{ label: 'Best 60 s', value: st.best[60] === undefined ? '–' : String(st.best[60]), note: 'Right answers', key: 'la-best-60' },
      { label: 'Best 120 s', value: st.best[120] === undefined ? '–' : String(st.best[120]), note: 'Right answers', key: 'la-best-120' },
      { label: 'Right first try', value: st.n ? K.pct(st.right / st.n) : '–', note: K.plural(st.n, 'answer'), key: 'la-acc' }]));
    h.push(K.section('Per drill', '<div class="tbl-scroll"><table data-testid="la-table"><tr><th scope="col">Drill</th><th scope="col" class="n">Answered</th><th scope="col" class="n">Right first try</th><th scope="col" class="n">Average time</th><th scope="col" class="n">Target</th><th scope="col" class="n">Within target</th><th scope="col">State</th></tr>' +
      LA.DRILLS.map(function (d) {
        var e = st.drill[d[0]];
        return '<tr data-drill="' + d[0] + '"><td>' + d[3] + '. ' + esc(d[1]) + '<br><span class="small mid">' + esc(d[2]) + '</span></td><td class="n">' + e.n + '</td><td class="n">' + (e.n ? K.pct(e.acc) : '–') + '</td><td class="n">' + (e.avg ? K.sec(e.avg) : '–') + '</td><td class="n">' + e.target + ' s</td><td class="n">' + (e.within === null ? '–' : K.pct(e.within)) + '</td><td data-testid="la-state-' + d[0] + '">' + STATE[states[d[0]]] + '</td></tr>';
      }).join('') + (st.drill.chain.n ? '<tr data-drill="chain"><td>Exam chains<br><span class="small mid">every step of one matrix</span></td><td class="n">' + st.drill.chain.n + '</td><td class="n">' + K.pct(st.drill.chain.acc) + '</td><td class="n">' + (st.drill.chain.avg ? K.sec(st.drill.chain.avg) : '–') + '</td><td class="n">' + st.drill.chain.target + ' s</td><td class="n">' + (st.drill.chain.within === null ? '–' : K.pct(st.drill.chain.within)) + '</td><td>–</td></tr>' : '') + '</table></div>'));
    h.push(K.keys([['Enter', 'learn, no clock'], ['C', 'exam chain'], ['W  R', 'my weakest, my misses'], ['F  G', 'sprint 60 s, 120 s'], ['H', 'the methods (in Learn)'], ['M', 'method sheet'], ['Y  N  1–4', 'yes or no, a choice'], ['Tab', 'skip'], ['Esc', 'stop']]));
    K.main().innerHTML = h.join('');
    bindPage();
  }

  function bindPage() {
    function upd(fn, focus) { var s = settings(); fn(s); store(s); render(); var el = focus && $(focus); if (el) el.focus(); }
    $$('[data-la-drill]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = b.getAttribute('data-la-drill');
        upd(function (s) { var i = s.drills.indexOf(d); if (i >= 0) { if (s.drills.length > 1) s.drills.splice(i, 1); } else s.drills.push(d); }, '[data-la-drill="' + d + '"]');
      });
    });
    $('#la-all').addEventListener('click', function () { upd(function (s) { s.drills = LA.IDS.slice(); }, '#la-all'); });
    $('#la-none').addEventListener('click', function () { upd(function (s) { s.drills = [LA.IDS[0]]; }, '#la-none'); });
    $('#la-learn').addEventListener('click', function () { start('learn'); });
    $('#la-chain').addEventListener('click', function () { start('chain'); });
    $('#la-weak').addEventListener('click', startWeak);
    $('#la-replay').addEventListener('click', startReplay);
    $('#la-s60').addEventListener('click', function () { start('sprint', 60); });
    $('#la-s120').addEventListener('click', function () { start('sprint', 120); });
    $('#la-method').addEventListener('click', function () { K.go('learn', 'linalg/method'); });
    K.setKeys(function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Enter' || k === ' ') { start('learn'); return true; }
      if (k === 'c') { start('chain'); return true; }
      if (k === 'w') { startWeak(); return true; }
      if (k === 'r') { startReplay(); return true; }
      if (k === 'f') { start('sprint', 60); return true; }
      if (k === 'g') { start('sprint', 120); return true; }
      if (k === 'm') { K.go('learn', 'linalg/method'); return true; }
      return false;
    });
  }

  // One question reopened from its code: shown with its answer, reason and methods.
  function renderOne(drill, seed) {
    var q = LA.make(drill, seed);
    var h = [K.pageHead('Matrix reflexes', '<a href="#learn/linalg">Back to the drills</a>. Question code <span class="num">' + esc(drill) + ' #' + seed + '</span>.')];
    h.push(questionHtml(q));
    h.push('<div class="fq-result la-result" data-testid="la-result"><p class="verdict"><b>The answer is <span class="num" data-testid="la-right">' + esc(q.answerText) + '</span>.</b></p><p class="fq-why" data-testid="la-reason">' + esc(q.reason) + '</p>' +
      '<h3 class="sub-h">Methods, best first</h3>' + methodsHtml(q) + '</div>');
    K.main().innerHTML = h.join('');
    K.setKeys(function (e) { if (e.key === 'Escape') { K.go('learn', 'linalg'); return true; } return false; });
  }

  // ---------- the method sheet (#learn/linalg/method, key M): the 11 boxes with one worked example each, printable ----------

  function renderSheet() {
    var h = [K.pageHead('Method sheet', 'The method of each section of the foundations sheet, with one worked example. Print it, or keep it open.',
      '<button type="button" id="ms-print" data-testid="la-sheet-print">Print</button><button type="button" id="ms-back" data-testid="la-sheet-back">Back <kbd>Esc</kbd></button>')];
    h.push('<div class="mcards" data-testid="la-sheet">' + LA.SECTIONS.map(function (sec) {
      return '<article class="mcard" data-testid="la-sheet-card" data-section="' + sec.n + '"><h3>' + sec.n + '. ' + esc(sec.title) + '</h3>' +
        '<ul class="mc-legend">' + sec.trick.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        '<p><span class="mid">Example</span> ' + esc(sec.example.q) + '</p><ol class="la-meth">' + sec.example.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
        '<p class="small mid">Drills: ' + sec.drills.map(function (d) { return esc(LA.NAME[d]); }).join(', ') + '</p></article>';
    }).join('') + '</div>');
    K.main().innerHTML = h.join('');
    function back() { K.go('learn', 'linalg'); }
    $('#ms-back').addEventListener('click', back);
    $('#ms-print').addEventListener('click', function () { window.print(); });
    K.setKeys(function (e) { if (e.key === 'Escape') { back(); return true; } return false; });
  }

  // ---------- sessions ----------

  // Learn on the 5 drills that need work most (this session only: the toggles are left as they are).
  function startWeak() { start('learn', null, { drills: LA.weakest(K.data().rounds, 5) }); }
  // Learn on the questions you missed, as they were (same matrices), oldest first; it ends when the last one is done.
  function startReplay() { var q = LA.misses(K.data().rounds, 20); if (q.length) start('learn', null, { queue: q }); }

  function start(kind, duration, opts) {
    var s = settings();
    if (opts && opts.drills) s.drills = opts.drills;
    sess = { kind: kind, s: s, duration: kind === 'sprint' ? duration : null, deadline: kind === 'sprint' ? now() + duration * 1000 : null, rng: G.mulberry32(K.seed()), questions: [], score: 0,
      startedAt: new Date(now()).toISOString(), saved: false, q: null, result: null, last: null, hinted: false, queue: opts && opts.queue ? opts.queue.slice() : null, replay: !!(opts && opts.queue), focus: !!(opts && opts.drills) };
    K.onLeave(leave);
    if (kind === 'sprint') startTimer();
    next();
  }
  // Learn: the weakest drills more often (unseen 3, else 1 + 2 × the share not right first try); sprint: uniform.
  function pickDrill() {
    var drills = sess.s.drills, w;
    if (sess.kind === 'learn') {
      var st = LA.stats(K.data().rounds.concat([{ mode: 'LEARN', settings: { lesson: 'linalg-learn' }, questions: sess.questions }]));
      w = drills.map(function (d) { var e = st.drill[d]; return e.n ? 1 + 2 * (1 - e.acc) : 3; });
    } else w = drills.map(function () { return 1; });
    if (drills.length > 1 && sess.last) w = w.map(function (x, i) { return drills[i] === sess.last ? 0 : x; });
    var tot = w.reduce(function (a, b) { return a + b; }, 0), r = sess.rng() * tot, i = 0;
    while (i < w.length - 1 && r >= w[i]) { r -= w[i]; i++; }
    return drills[i];
  }
  function next() {
    if (sess.queue) {   // replaying misses: the questions as they were
      if (!sess.queue.length) { finish(); return; }
      var m = sess.queue.shift();
      sess.q = LA.make(m.drill, m.seed, m.step);
      sess.result = null; sess.hinted = false; sess.t0 = now();
      draw();
      return;
    }
    if (sess.kind === 'chain') {
      if (!sess.cs || sess.ci >= sess.cs.length) { sess.cs = LA.chain(Math.floor(sess.rng() * 4294967296) >>> 0); sess.ci = 0; }
      sess.q = sess.cs[sess.ci++];
      sess.result = null; sess.hinted = false; sess.t0 = now();
      draw();
      return;
    }
    var d = pickDrill();
    sess.last = d;
    sess.q = LA.make(d, Math.floor(sess.rng() * 4294967296) >>> 0);
    sess.result = null; sess.hinted = false; sess.t0 = now();
    draw();
  }
  function secondsLeft() { return Math.max(0, Math.ceil((sess.deadline - now()) / 1000)); }
  function cleanCount() { return sess.questions.filter(function (x) { return x.correct && !x.hinted; }).length; }

  function draw() {
    var q = sess.q, r = sess.result, learn = isLearn(), h = [];
    var sub = sess.queue ? 'Replaying your misses, ' + (sess.queue.length + 1) + ' left. No clock.' : learn ? (sess.questions.length ? cleanCount() + ' right first try of ' + sess.questions.length + '. No clock.' : 'No clock. H shows the methods for a question, best first.')
      : 'Score <b class="num" data-testid="la-score">' + sess.score + '</b>, <span class="num" data-testid="la-timer">' + secondsLeft() + '</span> s left';
    h.push(K.pageHead(sess.kind === 'chain' ? 'Matrix reflexes: exam chain' : learn ? 'Matrix reflexes: learn' : 'Matrix reflexes, ' + sess.duration + ' s', sub,
      '<button type="button" id="la-done" data-testid="la-done">' + (learn ? 'Done' : 'Stop') + ' <kbd>Esc</kbd></button>'));
    h.push(questionHtml(q));
    h.push(answerBlock(q, r));
    if (learn && !r) {
      h.push('<div class="row"><button type="button" id="la-hint" data-testid="la-hint">Methods <kbd>H</kbd></button></div>');
      h.push('<div class="la-methwrap" id="la-methwrap" data-testid="la-methwrap"' + (sess.hinted ? '' : ' hidden') + '>' + methodsHtml(q) + '<p class="small mid">This question now counts as helped.</p></div>');
    }
    if (r) h.push(reasonHtml(q, r.ok, learn) + '<div class="row"><button type="button" class="primary" id="la-next" data-testid="la-next">Next <kbd>Enter</kbd></button></div>');
    else h.push(K.keys((q.kind === 'yn' ? [['Y  N', 'answer']] : q.kind === 'choice' ? [['1–4', 'choose']] : [['Enter', 'check']]).concat(learn ? [['H', 'methods']] : [['Tab', 'skip']]).concat([['Esc', learn ? 'finish' : 'stop']])));
    K.main().innerHTML = h.join('');
    bindSession();
  }

  function showMethods() {
    if (!isLearn() || sess.result) return;
    sess.hinted = true;
    var w = $('#la-methwrap'); if (w) w.hidden = false;
    var b = $('#la-hint'); if (b) b.disabled = true;
  }

  function bindSession() {
    var q = sess.q, inp = $('#la-in');
    $('#la-done').addEventListener('click', finish);
    if (sess.result) { $('#la-next').addEventListener('click', next); $('#la-next').focus(); }
    else {
      $$('[data-yn]').forEach(function (b) { b.addEventListener('click', function () { answer(b.getAttribute('data-yn')); }); });
      $$('[data-opt]').forEach(function (b) { b.addEventListener('click', function () { answer(String(+b.getAttribute('data-opt') + 1)); }); });
      var hb = $('#la-hint'); if (hb) hb.addEventListener('click', function () { showMethods(); if (inp) inp.focus(); });
      if (inp) {
        inp.focus();
        inp.addEventListener('input', function () { if (sess && !sess.result && LA.check(q, inp.value).ok) answer(inp.value); });   // right: taken at once, no Enter
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); if (inp.value.trim()) answer(inp.value); }
          else if (e.key === 'Tab') { e.preventDefault(); skip(); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); }
          else if ((e.key === 'h' || e.key === 'H') && isLearn()) { e.preventDefault(); showMethods(); }
        });
      }
    }
    K.setKeys(function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Escape') { finish(); return true; }
      if (sess.result) { if (k === 'Enter') { next(); return true; } return false; }
      if (k === 'Tab') { skip(); return true; }
      if (k === 'h' && isLearn()) { showMethods(); return true; }
      if (q.kind === 'yn' && (k === 'y' || k === 'n')) { answer(k); return true; }
      if (q.kind === 'choice' && /^[1-4]$/.test(k)) { answer(k); return true; }
      return false;
    });
  }

  function record(given, ok, skipped) {
    var q = sess.q;
    var rec = { op: 'la', drill: q.drill, seed: q.seed, shown: q.shown, answer: q.answerText, given: skipped ? '' : String(given).trim(), correct: ok, timeMs: Math.max(1, now() - sess.t0), wrongAttempts: ok || skipped ? 0 : 1 };
    if (sess.hinted) rec.hinted = true;
    if (q.chain) rec.step = q.chain.step;
    if (skipped) { rec.skipped = true; rec.unanswered = true; }
    sess.questions.push(rec);
  }
  function answer(text) {
    if (!sess || sess.result || !sess.q) return;
    var q = sess.q, res = LA.check(q, text);
    if (res.value === null) {   // not readable as an answer here: say so, keep the question
      var inp = $('#la-in'); if (inp) { inp.classList.add('bad'); K.announce('Cannot read that as an answer.'); }
      return;
    }
    record(text, res.ok, false);
    if (sess.kind === 'sprint' && res.ok) { sess.score++; next(); return; }   // the sprint: no feedback on a right answer
    if (res.ok && !sess.hinted) sess.score++;
    sess.result = { ok: res.ok, given: String(text).trim(), value: res.value };
    draw();
  }
  function skip() { if (!sess || sess.result) return; record('', false, true); next(); }

  // ---------- the clock (sprints only) ----------

  function startTimer() {
    stop();
    timer = setInterval(function () {
      if (!sess || sess.kind !== 'sprint') { stop(); return; }
      if (now() >= sess.deadline) { finish(); return; }
      var t = document.querySelector('[data-testid="la-timer"]');
      if (t) t.textContent = secondsLeft();
    }, 100);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  // ---------- saving and the end ----------

  function save() {
    if (!sess || sess.saved || !sess.questions.length) return null;
    sess.saved = true;
    var learn = isLearn();
    var round = { id: AT.Storage.uuid(), startedAt: sess.startedAt, mode: 'LEARN', settings: learn ? { lesson: sess.kind === 'chain' ? 'linalg-chain' : 'linalg-learn', drills: sess.kind === 'chain' ? [] : sess.s.drills.slice(), replay: sess.replay || undefined, focus: sess.focus || undefined } : { lesson: 'linalg-sprint-' + sess.duration, duration: sess.duration, drills: sess.s.drills.slice() },
      score: cleanCount(), questions: sess.questions };
    K.data().rounds.push(round);
    K.save();
    return round;
  }
  function leave() { stop(); save(); sess = null; }

  function finish() {
    stop();
    if (!sess) return;
    var round = save(), kind = sess.kind, duration = sess.duration, qs = sess.questions;
    K.onLeave(null);
    sess = null;
    if (!round) { render(); return; }
    var learn = kind !== 'sprint', title = kind === 'chain' ? 'Matrix reflexes: exam chain' : learn ? 'Matrix reflexes: learn' : 'Matrix reflexes, ' + duration + ' s';
    var right = qs.filter(function (x) { return x.correct && !x.hinted; }).length, wrong = qs.filter(function (x) { return !x.correct && !x.skipped; }).length;
    var helped = qs.filter(function (x) { return x.hinted; }).length, skipped = qs.filter(function (x) { return x.skipped; }).length;
    var h = ['<div class="end">', '<h1 class="sr-only">' + esc(title) + ' finished</h1>'];
    h.push(K.endHead(String(round.score), title, right + ' right' + (learn ? ' first try' : '') + ', ' + wrong + ' wrong' + (helped ? ', ' + helped + ' with the methods' : '') + (skipped ? ', ' + skipped + ' skipped' : '')));
    h.push(K.endButtons([['again', kind === 'chain' ? 'Another chain' : learn ? 'Learn again' : 'Sprint again', 'Enter'], ['l', 'Back to the drills', 'L'], ['a', 'See today’s analysis', 'A']]));
    var per = {};
    qs.forEach(function (x) { var e = per[x.drill] = per[x.drill] || { n: 0, right: 0, t: 0 }; if (x.skipped) return; e.n++; if (x.correct && !x.hinted) e.right++; e.t += x.timeMs; });
    h.push(K.section('By drill', '<div class="tbl-scroll"><table data-testid="la-end-drills"><tr><th scope="col">Drill</th><th scope="col" class="n">Answered</th><th scope="col" class="n">Right first try</th><th scope="col" class="n">Average time</th></tr>' +
      Object.keys(per).map(function (d) { var e = per[d]; return '<tr><td>' + esc(LA.NAME[d]) + '</td><td class="n">' + e.n + '</td><td class="n">' + e.right + '</td><td class="n">' + (e.n ? K.sec(e.t / e.n) : '–') + '</td></tr>'; }).join('') + '</table></div>'));
    var misses = qs.filter(function (x) { return !x.correct; });
    h.push(K.section('Misses and skips', misses.length ? '<ol class="fq-review" data-testid="la-review">' + misses.map(function (x) {
      var q = LA.make(x.drill, x.seed, x.step);
      return '<li><details open><summary><span class="fq-r">' + (x.skipped ? 'Skipped' : 'Wrong') + ', ' + esc(q.name) + '</span> ' + esc(x.shown) + '</summary><div class="fq-rd"><div class="la-mats">' + q.mats.map(gridHtml).join('') + '</div>' +
        '<p>' + (x.given ? 'You answered <b class="num">' + esc(x.given) + '</b>. ' : '') + 'Answer: <b class="num">' + esc(x.answer) + '</b>. ' + esc(q.reason) + '.' + (x.drill === 'chain' ? '' : ' <a href="#learn/linalg/q/' + x.drill + '/' + x.seed + '">Open</a>') + '</p>' +
        '<h3 class="sub-h">Methods, best first</h3>' + methodsHtml(q) + '</div></details></li>';
    }).join('') + '</ol>' : '<p class="mid">None. Clean round.</p>'));
    h.push('</div>');
    K.main().innerHTML = h.join('');
    var actions = { again: function () { start(kind, duration); }, l: function () { K.go('learn', 'linalg'); }, a: function () { K.go('stats', 'day/' + K.todayKey()); } };
    K.bindEndButtons(actions);
    K.endKeys(actions);
  }

  AT.LinalgUI = { render: render };
})();
