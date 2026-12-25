/*
 * end-ui.js — End screens and the analysis of one round.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var OP_SYM = K.OP_SYM, OP_NAME = K.OP_NAME, esc = K.esc, $$ = K.$$, todayKey = K.todayKey, sec = K.sec, f1 = K.f1, signed = K.signed, label = K.label, plural = K.plural, section = K.section, stats = K.stats, facts = K.facts, go = K.go, pct = K.pct, dsec = K.dsec;
  function coachNext() { return K.coachNext.apply(null, arguments); }
  function playPool() { return K.playPool.apply(null, arguments); }
  function playInterview() { return K.playInterview.apply(null, arguments); }
  function playMatrix() { return K.playMatrix.apply(null, arguments); }
  var endShownAt = 0;

  // ---------- End screens ----------

  function endKeys(actions) {
    // Swallow keys typed as time ran out: the keys arm 400 ms after the end screen appears.
    // A timer (not a Date.now() comparison) keeps this on the same clock as the round itself.
    var armed = false, token = ++endShownAt;
    setTimeout(function () { if (token === endShownAt) armed = true; }, 400);
    K.screenKeys = function (e) {
      if (!armed) return true;
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Enter') { actions.again(); return true; }
      if (k === 'h') { trainHome(); return true; }
      if (actions[k]) { actions[k](); return true; }
      return false;
    };
  }

  // Visible buttons for every end-screen key, so the mouse works as well as the keyboard.
  function endButtons(list) {
    return '<div class="row end-actions">' + list.map(function (b, i) {
      return '<button type="button" class="' + (i === 0 ? 'primary' : '') + '" data-act="' + b[0] + '">' + esc(b[1]) + ' <kbd>' + b[2] + '</kbd></button>';
    }).join('') + '</div>';
  }
  function bindEndButtons(actions) {
    $$('[data-act]').forEach(function (b) { b.addEventListener('click', function () { actions[b.getAttribute('data-act')](); }); });
  }

  function endHead(score, title, sub) {
    return '<div class="end-head"><div class="score" data-testid="end-score">' + score + '</div><p class="sub"><b>' + esc(title) + '</b>' + esc(sub) + '</p></div>';
  }

  function ordinal(n) {
    var t = n % 100, s = t >= 11 && t <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th';
    return n + s;
  }

  // Seconds per question across the round, with the round median as a reference line.
  function timeLine(series, med, name) {
    var xs = series.map(function (_, i) { return i + 1; });
    return C.legend([{ kind: 'line', label: 'Seconds per question' }, { kind: 'dot', label: 'Round median ' + sec(med) }]) + C.line({
      xs: xs, h: 160, xName: 'Question ', label: name + ' seconds per question',
      series: [{ ys: series.map(function (x) { return x.s; }), kind: 'line', name: 'time' }],
      hlines: [{ y: med / 1000, kind: 'dot', name: 'round median' }], fmt: function (v) { return v.toFixed(1) + 's'; }, zero: true
    }) + C.table(['Question', 'Seconds'], series.map(function (x, i) { return [i + 1 + '. ' + x.q.shown, x.s.toFixed(1)]; }));
  }

  function showEnd(round, again) {
    var rounds = data.rounds, today = todayKey(), mode = S.effMode(round);
    var nToday = rounds.filter(function (r) { return S.dayKey(r.startedAt) === today; }).length;
    var rep = S.roundReport(rounds, round);
    var slowQs = rep.slowest.slice(0, 5).filter(function (q) { return q.op !== 'iv'; });
    var h = ['<div class="end">'];
    h.push('<h1 class="sr-only">Round finished</h1>');
    var cn = round.coach ? coachNext(round) : null;
    h.push(endHead(round.score, label(mode), round.coach ? 'Road to 60, block ' + round.coach.block : 'Round ' + nToday + ' today' + (round.extra ? ', extra' : '')));
    if (cn) h.push('<p class="notice strong coach-next" data-testid="coach-next">' + esc(cn.line) + '</p>');
    h.push(endButtons([['again', cn ? cn.label : 'Play again', 'Enter']].concat(slowQs.length && !cn ? [['d', 'Drill these slow questions', 'D']] : [])
      .concat([['a', 'See today’s analysis', 'A'], ['h', homeLabel(), 'H']])));

    h = h.concat(endBody(round, rep, true));
    h.push('</div>');
    main.innerHTML = h.join('');
    var actions = {
      again: again,
      d: function () {
        if (!slowQs.length) return;
        if (round.mode === 'MATRIX') playMatrix(round.settings, slowQs);
        else playPool(slowQs, 0.7, round.settings.ops || round.settings.types ? round.settings : G.modeSettings('P2'), 'slow');
      },
      a: function () { go('stats', 'day/' + todayKey()); },
      h: trainHome
    };
    bindEndButtons(actions);
    endKeys(actions);
  }

  // The analysis of one round under its head: summary tiles, takeaways, then the details. live = the end screen of a
  // round just played (fatigue warning, "details below"); the Stats round page shows a past round without them.
  function endBody(round, rep, live) {
    var mode = rep.mode, rk = rep.rank, med = rep.median, h = [];
    // Summary: what you read at a glance.
    var avgNote = rep.avg7 === null ? 'First day in this mode' : 'Average ' + f1(rep.avg7);
    if (rep.threshold) avgNote += ', threshold ' + rep.threshold;
    var rankNote = rk.of === 1 ? 'First round in this mode' : rk.best ? (rk.tied ? 'Ties your best' : 'Personal best') :
      rk.bestToday ? 'Best today' : rk.place / rk.of <= 0.5 ? 'Top ' + Math.max(1, Math.round(rk.place / rk.of * 100)) + '%' : '';
    h.push(stats([
      { label: 'Compared with your last 7 days played', value: rep.avg7 === null ? '–' : signed(round.score - rep.avg7), note: avgNote, key: 'vs-average' },
      { label: 'Median time', value: med ? sec(med) : '–', note: rep.usualMedian ? 'Usually ' + sec(rep.usualMedian) : 'Per question', key: 'median' },
      { label: 'First-try accuracy', value: pct(rep.firstTry), note: plural(rep.wrongAttempts, 'wrong attempt') + (rep.skipped ? ', ' + rep.skipped + ' skipped' : ''), key: 'accuracy' },
      { label: 'Rank in this mode', value: rk.of === 1 ? '–' : rk.best ? 'Best' : ordinal(rk.place), note: rk.of > 1 && !rk.best ? 'Of ' + rk.of + (rankNote ? ', ' + rankNote.toLowerCase() : '') : rankNote, key: 'rank' }
    ]));
    h.push('<ul class="takeaways" data-testid="end-takeaways" aria-label="Takeaways">' + rep.takeaways.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>');
    if (live) {
      var ss = S.sessionsForMode(data.rounds, mode).filter(function (s) { return s.day === todayKey(); });
      if (ss.length && S.fatigue(ss[0].scores)) h.push('<div class="notices"><p class="notice strong">Your scores are dropping. Stop here or take a 10-minute break.</p></div>');
    }
    if (rep.answered && live) h.push('<p class="small mid end-more">Details below: pace, operations, freezes and every question.</p>');

    // Details, for when you scroll.
    if (rep.answered >= 2) {
      var p = rep.pace, t = p.duration / 3, labels = [0, 1, 2].map(function (i) { return Math.round(t * i) + '–' + Math.round(t * (i + 1)) + ' s'; });
      var pc = ['<p class="sec-intro">How long each answer took, in the order you saw them.</p>', timeLine(rep.series, med, label(mode))];
      pc.push('<p class="chart-cap">Answers per third of the clock</p>' + C.bars({
        values: p.thirds.map(function (x) { return x.answers; }), labels: labels, h: 110, w: 420, label: 'Answers per third of the clock',
        tips: p.thirds.map(function (x, i) { return { t: labels[i] + ' of the clock', rows: [{ v: String(x.answers), l: 'answers' }, { v: x.median ? sec(x.median) : '–', l: 'median time' }] }; })
      }));
      pc.push(facts(p.thirds.map(function (x, i) { return ['Median time, ' + labels[i], x.median ? sec(x.median) : '–']; })));
      if (p.change !== null) pc.push('<p>' + (Math.abs(p.change) < 0.05 ? 'Your pace stays steady from start to finish.' :
        'You are <b>' + Math.round(Math.abs(p.change) * 100) + '% ' + (p.change > 0 ? 'slower' : 'faster') + '</b> in the last third than in the first.') + '</p>');
      h.push(section('Through the round', pc.join(''), null, 'end-pace'));
    }
    if (rep.ops.length > 1 || rep.ops.some(function (o) { return o.usualMedian; })) {
      h.push(section('Per operation', '<p class="sec-intro">This round against your other ' + esc(label(rep.mode)) + ' rounds.</p>' +
        '<div class="tbl-scroll"><table><tr><th scope="col">Operation</th><th scope="col" class="n">Questions</th><th scope="col" class="n">Median</th><th scope="col" class="n">Usually</th>' +
        '<th scope="col" class="n">Change</th><th scope="col" class="n">Wrong</th><th scope="col" class="n">Time share</th></tr>' +
        rep.ops.map(function (o) {
          return '<tr><td>' + OP_SYM[o.op] + ' ' + OP_NAME[o.op].toLowerCase() + '</td><td class="n">' + o.n + '</td><td class="n">' + sec(o.median) + '</td><td class="n">' +
            (o.usualMedian ? sec(o.usualMedian) : '–') + '</td><td class="n">' + (o.usualMedian ? '<b>' + dsec(o.median - o.usualMedian) + '</b>' : '–') +
            '</td><td class="n">' + o.wrong + '</td><td class="n">' + pct(o.share) + '</td></tr>';
        }).join('') + '</table></div>'));
    }
    if (rep.answered >= 2) {
      var bl = ['Under 1 s', '1–2 s', '2–3 s', '3–4 s', '4 s or more'];
      h.push(section('Time spread', '<p class="chart-cap">Answers by time taken</p>' + C.bars({
        values: rep.buckets, labels: bl, h: 110, w: 420, label: 'Answers by time taken',
        tips: rep.buckets.map(function (v, i) { return { t: bl[i], rows: [{ v: String(v), l: 'answers' }, { v: pct(v / rep.answered), l: 'of the round' }] }; })
      }) + facts([
        ['Median', sec(med)], ['Middle half', sec(rep.q1) + ' to ' + sec(rep.q3)],
        ['Answers per minute', f1(rep.perMinute)]
      ])));
    }
    if (rep.freezes.length) {
      h.push(section('Freezes', '<p class="sec-intro">Questions that took more than 3 times your median, or over 8 seconds.</p>' + rep.freezes.map(function (f) {
        return '<p class="freeze"><b>' + esc(f.q.shown) + '</b> took <b class="num">' + sec(f.q.timeMs) + '</b>. ' + esc(f.advice) + '</p>';
      }).join('')));
    }
    if (rep.slowest.length) {
      h.push(section('Slowest questions', '<table class="compact"><tr><th scope="col">Question</th><th scope="col" class="n">Time</th><th scope="col">Note</th></tr>' + rep.slowest.map(function (q) {
        return '<tr><td class="num">' + esc(q.shown) + ' = ' + q.answer + '</td><td class="n">' + sec(q.timeMs) + '</td><td class="mid">' +
          (q.skipped ? 'Skipped' : q.missed ? 'Missed (wrong digit)' : q.unanswered ? 'Not answered' : q.noPoint ? 'No point (wrong digit)' : q.wrongAttempts ? plural(q.wrongAttempts, 'wrong attempt') : '') + '</td></tr>';
      }).join('') + '</table>'));
    }
    if (rep.slower.length || rep.faster.length) {
      var list = function (xs) {
        if (!xs.length) return '<p class="small">None this round.</p>';
        return '<ol class="weak">' + xs.map(function (x) {
          return '<li><span class="f">' + esc(x.label) + '</span><span class="m">' + sec(x.before) + ' → ' + sec(x.today) + '</span></li>';
        }).join('') + '</ol>';
      };
      h.push(section('Facts this round', '<p class="sec-intro">Your usual median time, then this round. A fact needs 3 earlier attempts to show here.</p>' +
        '<h3 class="sub-h">Slower than usual</h3>' + list(rep.slower) + '<h3 class="sub-h">Faster than usual</h3>' + list(rep.faster)));
    }
    if (round.questions.length) {
      var frozen = rep.freezes.map(function (f) { return f.q; });
      h.push(section('Every question', '<div class="tbl-scroll"><table class="compact" data-testid="end-all-questions"><tr><th scope="col" class="n">#</th><th scope="col">Question</th><th scope="col" class="n">Time</th>' +
        '<th scope="col" class="n">Wrong</th><th scope="col">Note</th></tr>' + round.questions.map(function (q, i) {
          return '<tr><td class="n">' + (i + 1) + '</td><td class="num">' + esc(q.shown) + ' = ' + q.answer + '</td><td class="n">' + sec(q.timeMs) + '</td><td class="n">' +
            (q.wrongAttempts || '') + '</td><td class="mid">' + (q.skipped ? 'Skipped' : q.missed ? 'Missed (wrong digit)' : q.unanswered ? 'Not answered' : q.noPoint ? 'No point (wrong digit)' : frozen.indexOf(q) >= 0 ? 'Freeze' : '') + '</td></tr>';
        }).join('') + '</table></div>'));
    }
    return h;
  }

  // H on an end screen: the Train page of the skill you just played.
  // After a round started on Play, H goes back there.
  function onPlay() { return location.hash.split('/')[0] === '#play'; }
  function homeLabel() { return onPlay() ? 'Play' : 'Train'; }
  function trainHome() {
    if (onPlay()) { go('play'); return; }
    var r = data.rounds[data.rounds.length - 1]; go('train', (r && AT.Skills.skillOf(r)) || undefined);
  }

  var IV_TYPES = { int: 'Integers', dec: 'Decimals', frac: 'Fractions', pct: 'Percentages', mag: 'Estimates' };

  function showInterviewEnd(round) {
    var qs = round.questions.filter(function (q) { return !q.unanswered; }), inSession = K.takeContinue();
    var h = ['<div class="end">', '<h1 class="sr-only">Interview sim finished</h1>'];
    h.push(endHead(round.score, 'Interview sim', 'Net score. ' + round.right + ' right, ' + round.wrong + ' wrong, ' + round.skipped + ' skipped, ' +
      qs.length + ' of ' + (round.settings.count || 80) + ' questions reached'));
    h.push(endButtons(inSession ? [['again', 'Continue the session', 'Enter']] : [['again', 'Play again', 'Enter'], ['a', 'See today’s analysis', 'A'], ['h', homeLabel(), 'H']]));
    if (inSession) h.push('<p data-testid="end-next">' + esc(K.todayNextLine()) + '</p>');
    h = h.concat(interviewBody(round));
    h.push('</div>');
    main.innerHTML = h.join('');
    var actions = inSession ? { again: function () { K.continueToday(); } }
      : { again: function () { playInterview(); }, a: function () { go('stats', 'day/' + todayKey()); }, h: trainHome };
    bindEndButtons(actions);
    endKeys(actions);
  }

  // The interview sim's analysis (end screen and the Stats round page).
  function interviewBody(round) {
    var qs = round.questions.filter(function (q) { return !q.unanswered; });
    var answered = qs.filter(function (q) { return !q.skipped; }), right = answered.filter(function (q) { return q.correct; });
    var h = [];
    var slow = S.shouldSkip(round.questions), rate = S.attemptRate(S.tally(round, round.settings.negMark));
    if (round.penalty === undefined) h.push('<p class="mid small" data-testid="old-scoring">Old scoring: saved before rounds recorded right, wrong and skipped.</p>');
    h.push(stats([
      { label: 'Accuracy', value: (answered.length ? Math.round(right.length / answered.length * 100) : 0) + '%', note: right.length + ' of ' + answered.length + ' answered', key: 'accuracy' },
      { label: 'Median time', value: qs.length ? sec(S.median(qs.map(function (q) { return q.timeMs; }))) : '–', note: 'Per question', key: 'average-time' },
      { label: 'Skipped', value: String(qs.filter(function (q) { return q.skipped; }).length), note: 'With Tab', key: 'skipped' },
      { label: 'Attempted', value: rate === null ? '–' : Math.round(rate * 100) + '%', note: 'Of the questions reached', key: 'attempt' },
      { label: 'Should have skipped', value: String(slow.length), note: 'Wrong after twice your median time', key: 'should-skip' }
    ]));
    var rows = ['<table><tr><th scope="col">Type</th><th scope="col" class="n">Seen</th><th scope="col" class="n">Right</th><th scope="col" class="n">Wrong</th><th scope="col" class="n">Skipped</th><th scope="col" class="n">Median time</th></tr>'];
    Object.keys(IV_TYPES).forEach(function (t) {
      var x = qs.filter(function (q) { return q.type === t; });
      if (!x.length) return;
      rows.push('<tr><td>' + IV_TYPES[t] + '</td><td class="n">' + x.length + '</td><td class="n">' + x.filter(function (q) { return q.correct; }).length +
        '</td><td class="n">' + x.filter(function (q) { return !q.correct && !q.skipped; }).length + '</td><td class="n">' + x.filter(function (q) { return q.skipped; }).length +
        '</td><td class="n">' + sec(S.median(x.map(function (q) { return q.timeMs; }))) + '</td></tr>');
    });
    rows.push('</table>');
    h.push(section('By question type', rows.join('')));
    var wrongs = answered.filter(function (q) { return !q.correct; }).slice(0, 10);
    if (wrongs.length) {
      h.push(section('Wrong answers', '<table><tr><th scope="col">Question</th><th scope="col">Your answer</th><th scope="col">Right answer</th></tr>' + wrongs.map(function (q) {
        return '<tr><td class="num">' + esc(q.shown) + '</td><td class="num mid">' + esc(q.given) + '</td><td class="num">' + esc(q.answerText) + '</td></tr>';
      }).join('') + '</table>'));
    }
    if (qs.length >= 2) {
      var med = S.median(qs.map(function (q) { return q.timeMs; }));
      h.push(section('Through the round', '<p class="sec-intro">How long each question took, in the order you saw them.</p>' +
        timeLine(qs.map(function (q) { return { q: q, s: q.timeMs / 1000 }; }), med, 'Interview sim'), null, 'end-pace'));
    }
    if (qs.length) {
      h.push(section('Every question', '<div class="tbl-scroll"><table class="compact" data-testid="end-all-questions"><tr><th scope="col" class="n">#</th><th scope="col">Question</th><th scope="col">Your answer</th>' +
        '<th scope="col">Right answer</th><th scope="col" class="n">Time</th><th scope="col">Result</th></tr>' + qs.map(function (q, i) {
          return '<tr><td class="n">' + (i + 1) + '</td><td class="num">' + esc(q.shown) + '</td><td class="num mid">' + (q.skipped ? '' : esc(q.given)) + '</td><td class="num">' +
            esc(q.answerText) + '</td><td class="n">' + sec(q.timeMs) + '</td><td' + (q.correct ? '' : ' class="mid"') + '>' + (q.skipped ? 'Skipped' : q.correct ? 'Right' : slow.indexOf(q) >= 0 ? 'Wrong, should have skipped' : 'Wrong') + '</td></tr>';
        }).join('') + '</table></div>'));
    }
    return h;
  }

  K.endKeys = endKeys;
  K.endButtons = endButtons;
  K.bindEndButtons = bindEndButtons;
  K.endHead = endHead;
  K.showEnd = showEnd;
  K.endBody = endBody;
  K.showInterviewEnd = showInterviewEnd;
  K.interviewBody = interviewBody;
})();
