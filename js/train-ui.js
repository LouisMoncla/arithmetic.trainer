/*
 * train-ui.js — Train: one card per skill (#train), a page per skill (#train/<id>), and the screens that live inside
 * one: arithmetic (Play's rows and Road to 60), finance, and matrices under tricks. The list of skills is js/skills.js.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var S = AT.Stats, Skills = AT.Skills, K = AT.UI.kit;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var esc = K.esc, $ = K.$, $$ = K.$$, pageHead = K.pageHead, section = K.section, plural = K.plural, fmtDate = K.fmtDate;
  var PENALTIES = [[0, '0'], [0.5, '−0.5'], [1, '−1']];

  function readyBar(r) {
    if (r.value === null) return '<p class="ready-note mid">Not enough data (' + r.n + ' of ' + Skills.MIN_ROUNDS + ' rounds)</p>';
    return '<div class="ready" role="img" aria-label="Readiness ' + r.value + ' out of 100"><span style="width:' + r.value + '%"></span></div>' +
      '<p class="ready-note">Readiness <b class="num">' + r.value + '</b> / 100</p>';
  }
  function last(r) { return r.lastDay ? 'Last practised ' + fmtDate(r.lastDay + 'T12:00:00') : 'Not practised yet'; }

  function open(skill, mode) {
    if (mode.route) K.go.apply(null, [mode.route.split('/')[0], mode.route.split('/').slice(1).join('/') || undefined]);
    else K.startMode(mode.launch);
  }

  function renderCards() {
    var today = K.todayKey();
    var h = [pageHead('Train', 'Pick a skill. Readiness comes from your recent rounds.')];
    h.push('<div class="cards" data-testid="train-cards">' + Skills.SKILLS.map(function (s, i) {
      var soon = s.status === 'soon', r = soon ? null : Skills.readiness(data.rounds, s.id, today);
      return '<section class="card' + (soon ? ' soon' : '') + '" data-testid="train-card-' + s.id + '">' +
        '<h2>' + (soon ? esc(s.name) : '<a href="#train/' + s.id + '">' + esc(s.name) + '</a>') + ' <kbd>' + (i + 1) + '</kbd></h2>' +
        '<p>' + esc(s.blurb) + '</p><p class="mid small">' + esc(s.interviewWhy) + '</p>' +
        (soon ? '<p class="ready-note mid">Soon</p>' : readyBar(r) + '<p class="mid small">' + last(r) + '</p>' +
          '<div class="card-modes">' + s.modes.map(function (m) {
            return '<button type="button" data-skill="' + s.id + '" data-open="' + m.id + '">' + esc(m.label) + '</button>';
          }).join('') + '</div>') + '</section>';
    }).join('') + '</div>');
    main.innerHTML = h.join('');
    $$('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = Skills.get(b.getAttribute('data-skill'));
        open(s, s.modes.filter(function (m) { return m.id === b.getAttribute('data-open'); })[0]);
      });
    });
    K.setKeys(function (e) {
      var s = /^[1-9]$/.test(e.key) && Skills.SKILLS[+e.key - 1];
      if (s && s.status === 'live') { K.go('train', s.id); return true; }
      return false;
    });
  }

  function renderSkill(skill) {
    var r = Skills.readiness(data.rounds, skill.id, K.todayKey());
    var mine = data.rounds.filter(function (x) { return Skills.skillOf(x) === skill.id; });
    var h = [pageHead(skill.name, '<a href="#train">← Train</a> <kbd>Esc</kbd>'), '<p class="sec-intro">' + esc(skill.blurb) + ' ' + esc(skill.interviewWhy) + '</p>', readyBar(r)];
    h.push('<ol class="modes" data-testid="skill-modes">' + skill.modes.map(function (m, i) {
      return '<li><button type="button" class="mode" data-open="' + m.id + '"><span class="k">' + (i + 1) + '</span><span class="nm">' + esc(m.label) +
        '</span><span class="ds">' + esc(m.desc) + '</span><span class="tag"></span></button></li>';
    }).join('') + '</ol>');
    var net = skill.modes.some(function (m) { return m.scoring === 'net'; });
    if (net) {
      h.push(section('Wrong answer', '<div class="seg" role="group" aria-label="Penalty for a wrong answer" data-testid="skill-penalty">' + PENALTIES.map(function (p) {
        var on = Number(data.settings.negMark) === p[0];
        return '<button type="button" data-penalty="' + p[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + p[1] + '</button>';
      }).join('') + '</div><p class="mid small">A right answer is +1 and a skip (Tab) is 0. Press Enter to send each answer.</p>'));
    }
    var recent = mine.slice(-8).reverse();
    h.push(section('Your rounds', recent.length ? '<table class="compact" data-testid="skill-rounds"><tr><th scope="col">Day</th><th scope="col">Round</th><th scope="col" class="n">Score</th>' +
      (net ? '<th scope="col" class="n">Accuracy</th>' : '') + '</tr>' + recent.map(function (x) {
        var acc = net ? S.accuracyRate(S.tally(x, x.settings.negMark)) : null;
        return '<tr><td><a href="#stats/round/' + encodeURIComponent(x.id) + '">' + fmtDate(x.startedAt) + '</a></td><td>' + esc(K.label(S.effMode(x))) + '</td><td class="n">' + x.score + '</td>' +
          (net ? '<td class="n">' + (acc === null ? '–' : Math.round(acc * 100) + '%') + '</td>' : '') + '</tr>';
      }).join('') + '</table>' : '<p class="mid">No rounds yet.</p>', recent.length ? plural(mine.length, 'round') + ' in all' : null));
    main.innerHTML = h.join('');
    $$('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () { open(skill, skill.modes.filter(function (m) { return m.id === b.getAttribute('data-open'); })[0]); });
    });
    $$('[data-penalty]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-penalty');
        data.settings.negMark = Number(v); K.save(); renderSkill(skill); $('[data-penalty="' + v + '"]').focus();
      });
    });
    K.setKeys(function (e) {
      if (e.key === 'Escape') { K.go('train'); return true; }
      var m = /^[1-9]$/.test(e.key) && skill.modes[+e.key - 1];
      if (m) { open(skill, m); return true; }
      return false;
    });
  }

  function render() {
    var parts = K.parts(), id = parts[1], skill = id && Skills.get(id);
    if (!skill || skill.status !== 'live') return renderCards();
    if (id === 'arith') return K.openScreen(parts[2] === 'road' ? 'road' : 'play', ['play']);
    if (id === 'fin') return K.openScreen('finance', ['finance'].concat(parts.slice(2)));
    if (id === 'tricks' && parts[2] === 'matrices') return K.openScreen('matrices', ['matrices']);
    renderSkill(skill);
  }

  AT.UI.addScreen('train', render);
})();
