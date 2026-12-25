/*
 * today-ui.js — Today (the first page): pick 10, 20 or 30 minutes and play the session block by block.
 * Every session round comes back here; the plan itself is js/today.js.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var S = AT.Stats, Skills = AT.Skills, T = AT.Today, G = AT.Generator, K = AT.UI.kit;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var esc = K.esc, $ = K.$, $$ = K.$$, pageHead = K.pageHead, section = K.section, stats = K.stats, plural = K.plural;

  function chosen() { var v = data.settings.today && data.settings.today.budget; return T.BUDGETS.indexOf(v) >= 0 ? v : 20; }

  function run(state) {
    var i = state.next.block, b = state.blocks[i], step = b.steps[state.next.step];
    var tag = { budget: state.budget, block: i, kind: b.kind };
    if (step.type === 'proba') { K.expectRound(tag, 'learn'); K.ui.autoSprint = step.duration; K.go('learn', 'proba'); return; }
    K.expectRound(tag, 'today');
    if (step.type === 'mode') K.startMode(step.id);
    else if (step.type === 'finance') K.playFinanceSprint(step.duration);
    else K.playInterview({ count: step.count, duration: step.duration, questions: step.type === 'review' ? step.questions : null });
  }

  // From a session round's end screen: Enter plays the next round straight away, or shows the summary.
  function current() { return T.session(data.rounds, K.todayKey(), chosen()); }
  K.todayNextLine = function () {
    var state = current();
    if (state.done) return 'That was the last block: Enter shows the summary.';
    var b = state.blocks[state.next.block];
    return 'Next: ' + b.label + (b.steps.length > 1 ? ', round ' + (state.next.step + 1) + ' of ' + b.steps.length : '') + '.';
  };
  K.continueToday = function () {
    var state = current();
    if (state.done) { K.go('today'); return; }
    K.setHash('today');   // so Esc in the next round comes back here, not to the page the last one was on
    run(state);
  };

  function accuracy(rounds) {
    var done = [];   // answered questions; right means right first time, so a corrected typo counts against you
    rounds.forEach(function (r) { (r.questions || []).forEach(function (q) { if (!q.skipped && !q.unanswered && !q.learned) done.push(q); }); });
    return done.length ? Math.round(done.filter(function (q) { return !S.isWrong(q); }).length / done.length * 100) + '%' : '–';
  }
  // One round in a line: its score, and accuracy when wrong answers cost.
  function line(r) {
    var net = /^INTERVIEW/.test(S.effMode(r));
    return esc(K.label(S.effMode(r))) + ', score <b class="num">' + r.score + '</b>' + (net ? ', accuracy <b class="num">' + accuracy([r]) + '</b>' : '');
  }
  function blockResult(b) {
    if (!b.rounds.length) return '';
    return plural(b.rounds.length, 'round') + ', score ' + Math.round(b.rounds.reduce(function (a, r) { return a + r.score; }, 0) * 100) / 100 + ', accuracy ' + accuracy(b.rounds);
  }

  function render() {
    K.expectRound(null);
    var today = K.todayKey(), state = T.session(data.rounds, today, chosen());
    var h = [pageHead('Today', state.done ? 'Done for today.' : 'One session across your skills. Stop whenever you like; it picks up where you left it.')];
    h.push('<div class="seg" role="group" aria-label="Time you have" data-testid="today-budget">' + T.BUDGETS.map(function (m) {
      var on = m === state.budget;
      return '<button type="button" data-budget="' + m + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + (state.started && !on ? ' disabled' : '') + '>' + m + ' min</button>';
    }).join('') + '</div>');
    var last = state.rounds[state.rounds.length - 1];
    if (last && !state.done) h.push('<p class="notice" data-testid="today-last">Last: ' + line(last) + '. <a href="#stats/round/' + encodeURIComponent(last.id) + '">See every question</a></p>');
    if (!state.done) {
      var b = state.blocks[state.next.block];
      h.push('<p data-testid="today-next">Next: ' + esc(b.label) + (b.steps.length > 1 ? ', round ' + (state.next.step + 1) + ' of ' + b.steps.length : '') + '.</p>',
        '<p><button type="button" id="today-start" class="primary" data-testid="today-start">' + (state.started ? 'Continue' : 'Start today’s session') + ' <kbd>Enter</kbd></button></p>');
    }
    h.push(section('Plan', '<ol class="modes" data-testid="today-plan">' + state.blocks.map(function (b, i) {
      var cur = state.next && state.next.block === i;
      return '<li><div class="mode' + (cur ? ' sel' : '') + '"><span class="k">' + (b.done ? '✓' : i + 1) + '</span><span class="nm">' + esc(b.label) + '</span>' +
        '<span class="ds">' + (blockResult(b) || plural(b.steps.length, 'round')) + '</span><span class="tag">' + (b.done ? 'Done' : '') + '</span></div></li>';
    }).join('') + '</ol>'));
    if (state.done) {
      var week = data.rounds.filter(function (r) { var d = (Date.parse(today) - Date.parse(S.dayKey(r.startedAt))) / 86400000; return d > 0 && d <= 7; });
      var nextSkill = Skills.get(T.ranked(data.rounds, today)[0]);
      h.push(section('Summary', stats([
        { label: 'Accuracy today', value: accuracy(state.rounds), note: 'This session', key: 'today-accuracy' },
        { label: 'Last 7 days', value: accuracy(week), note: 'Before today', key: 'today-week' },
        { label: 'Next time', value: esc(nextSkill.name), note: 'The skill most in need', key: 'today-next-skill' }
      ]), null, 'today-summary'));
    }
    var backup = K.backupNote(); if (backup) h.push('<div class="notices">' + backup + '</div>');
    main.innerHTML = h.join('');
    $$('[data-budget]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        data.settings.today = { budget: Number(btn.getAttribute('data-budget')) }; K.save(); render(); $('[data-budget="' + data.settings.today.budget + '"]').focus();
      });
    });
    if (!state.done) $('#today-start').addEventListener('click', function () { run(state); });
    var armed = Date.now() + 400;   // the Enter that ended the last round must not start the next one
    K.setKeys(function (e) {
      if (e.key === 'Enter' && !state.done) { if (Date.now() >= armed) run(state); return true; }
      return false;
    });
  }

  AT.UI.addScreen('today', render);
})();
