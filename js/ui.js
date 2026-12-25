/*
 * ui.js — the shell: shared state and helpers, routing, keys, theme, init, AT.UI.kit. Each screen is its own *-ui.js file.
 * Screens: play (home), road, learn, review, drill, stats, settings; plus end screens after a round.
 * Stats has three levels: an overview (benchmark, milestones, three tiles, what costs most, activity), one mode at a
 * time (tiles, progress chart, calendar, details on demand), and one day or one round. Esc goes back one level.
 * Users see "day" where the code says session: one session is one day (05:00 to 05:00) with any round.
 * Each screen may set `kit.screenKeys(e)`, which gets keys first and returns true when it handled one.
 *
 * Routes are hashes, with an optional section and argument that deep-link state:
 *   #stats  #stats/mode/P3  #stats/day/2026-10-20  #stats/round/<id>     #review/div   heatmap view (both | mul | div)
 * Old hashes (#session/…, #progress, #log, #stats/session/…, #stats/progress, #stats/log, #stats/review/…) redirect (MOVED).
 * Layout helpers (pageHead, section, stats, facts, keys, frow) give every screen the same structure.
 * Copy is sentence case, second person, plain words; no "a · b · c" strings (see docs/design-guidelines.md).
 * data-testid only where roles and labels are not enough (playwright-frontend conventions).
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;

  var data, main, leaveHook = null, binds = [];
  var ui = { sel: null, sort: { col: 'slowness', dir: -1 }, filter: 'all', importPending: null, customError: null };

  var LOG_MODES = ['TABLES', 'WTABLES', 'P2', 'P3', 'NORMAL120', 'DRILL', 'INTERVIEW', 'CUSTOM', 'SQUARES', 'PERCENT', 'TRICKS', 'COMBI'];
  // LOG_MODES, then one entry per lesson played as a Learn timed round ("LEARN-x11", "LEARN-fractions"),
  function logModes() {
    var played = {}, iv = {};
    var mx = {}, fin = {}, r60 = {}, ty = {}, la = {};   // one per matrix variant ("MATRIX-m9_9-60"), Finance kind ("FINANCE-sprint-120") and Road to 60 drill ("R60-borrow")
    data.rounds.forEach(function (r) {
      if (r.mode === 'LEARN') played[S.effMode(r)] = 1;
      if (r.mode === 'LEARN' && /^taylor-/.test(r.settings.lesson || '')) ty[S.effMode(r)] = 1;
      if (r.mode === 'LEARN' && /^linalg-/.test(r.settings.lesson || '')) la[S.effMode(r)] = 1;   // Matrix reflexes sprints
      if (r.mode === 'MATRIX') mx[S.effMode(r)] = 1;
      if (r.mode === 'FINANCE') fin[S.effMode(r)] = 1;
      if (r.mode === 'R60') r60[S.effMode(r)] = 1;
      if (r.mode === 'INTERVIEW' && S.effMode(r) !== 'INTERVIEW') iv[S.effMode(r)] = 1;
    });
    var drillAt = function (m) { var i = ROAD_DRILLS.indexOf(m.split('-')[1]); return i < 0 ? 99 : i; };
    var drills = Object.keys(r60).sort(function (a, b) { return drillAt(a) - drillAt(b) || (a < b ? -1 : 1); });
    return LOG_MODES.concat(Object.keys(G.trickNames()).concat(['fractions']).map(function (t) { return 'LEARN-' + t; }).filter(function (m) { return played[m]; }))
      .concat(Object.keys(iv).sort()).concat(Object.keys(ty).sort()).concat(Object.keys(la).sort()).concat(Object.keys(mx).sort()).concat(Object.keys(fin).sort()).concat(drills);
  }
  var THRESHOLDS = { P2: 18, P3: 25, NORMAL120: 60 };
  var OP_SYM = { add: '+', sub: '−', mul: '×', div: '÷' };
  var OP_NAME = { add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division' };

  // ---------- helpers ----------

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(sel) { return main.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(main.querySelectorAll(sel)); }
  function save() {
    var box = document.getElementById('app-alert');
    if (AT.Sync) AT.Sync.changed();
    if (Store.save(data)) { box.hidden = true; return; }
    box.textContent = 'Your last change could not be saved in this browser. Export your data in Settings to keep a copy.';
    box.hidden = false;
  }
  // Screen-reader announcement (visually hidden polite region).
  function announce(msg) { var l = document.getElementById('live'); l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 30); }
  function todayKey() { return S.dayKey(new Date().toISOString()); }
  function sec(ms) { return (ms / 1000).toFixed(1) + ' s'; }
  var f1 = P.f1;
  function signed(x) { return (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(1); }
  function label(mode) { return P.modeLabel(mode); }
  function seed() { return Date.now(); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  // Dates through Intl, never hand-formatted.
  var dayFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  function fmtDay(day) { var p = day.split('-').map(Number); return dayFmt.format(new Date(p[0], p[1] - 1, p[2])); }
  function fmtDate(iso) { return dayFmt.format(new Date(iso)); }

  // Layout pieces. `sub`, `body`, `aside`, `value`, `note` are HTML; titles and labels are escaped.
  function pageHead(title, sub, actions, testid) {
    return '<div class="page-head"><div><h1' + (testid ? ' data-testid="' + testid + '"' : '') + '>' + esc(title) + '</h1>' +
      (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="actions">' + actions + '</div>' : '') + '</div>';
  }
  function section(lbl, body, aside, testid) {
    return '<section class="sec"' + (testid ? ' data-testid="' + testid + '"' : '') + '><h2 class="sec-h"><span>' + esc(lbl) + '</span>' +
      (aside ? '<span class="sec-aside">' + aside + '</span>' : '') + '</h2>' + body + '</section>';
  }
  function stats(items) {
    return '<div class="stats" style="--n:' + items.length + '">' + items.map(function (i) {
      return '<div class="stat"' + (i.key ? ' data-testid="stat-' + i.key + '"' : '') + '><div class="lab">' + esc(i.label) + '</div><div class="val">' + i.value + '</div>' +
        (i.note ? '<div class="note">' + i.note + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // A compact label/value grid: [[label, value], …].
  function facts(pairs) {
    // Numbers wear the monospace face (the brief); words like "First time" stay in the text face.
    return '<dl class="facts">' + pairs.filter(Boolean).map(function (p) {
      var isNum = /^[−+-]?[\d.,]+( ?(s|%|days?))?$/.test(String(p[1]).trim());
      return '<div><dt>' + esc(p[0]) + '</dt><dd' + (isNum ? ' class="num"' : '') + '>' + p[1] + '</dd></div>';
    }).join('') + '</dl>';
  }
  function keys(pairs) {
    return '<p class="keys">' + pairs.map(function (p) { return '<span><kbd>' + p[0] + '</kbd>' + p[1] + '</span>'; }).join('') + '</p>';
  }
  // Label | control row. `forId` makes the label clickable for its control.
  function frow(lbl, control, hint, forId) {
    return '<div class="fl">' + (forId ? '<label for="' + forId + '">' + esc(lbl) + '</label>' : esc(lbl)) + '</div><div class="fc">' + control +
      (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
  }

  // Defined in the screen files, looked up when called.
  function baseOpts() { return kit.baseOpts.apply(null, arguments); }
  function renderPlay() { return kit.renderPlay.apply(null, arguments); }
  function renderRoad() { return kit.renderRoad.apply(null, arguments); }
  function endKeys() { return kit.endKeys.apply(null, arguments); }
  function endButtons() { return kit.endButtons.apply(null, arguments); }
  function bindEndButtons() { return kit.bindEndButtons.apply(null, arguments); }
  function endHead() { return kit.endHead.apply(null, arguments); }
  function renderMatrices() { return kit.renderMatrices.apply(null, arguments); }
  function renderLearn() { return kit.renderLearn.apply(null, arguments); }
  function statsRoute() { return kit.statsRoute.apply(null, arguments); }
  function renderStats() { return kit.renderStats.apply(null, arguments); }
  function renderSettings() { return kit.renderSettings.apply(null, arguments); }
  function onSyncChange() { return kit.onSyncChange.apply(null, arguments); }

  // ---------- routing ----------

  // The first page: the bare URL, unknown hashes and the logo go here.
  var HOME = 'today';
  var drawn = null;   // the hash of the page on screen: the address changes before `hashchange` redraws it
  // The top bar, in order: [screen, label, key]. Add, remove or reorder a tab here only.
  var TABS = [['play', 'Play', 'P'], ['today', 'Today', 'T'], ['train', 'Train', 'R'], ['learn', 'Learn', 'L'], ['stats', 'Stats', 'S']];
  function drawTabs() {
    document.querySelector('nav[aria-label="Main"]').innerHTML = TABS.map(function (t) {
      return '<a href="#' + t[0] + '" title="' + t[1] + ' (' + t[2] + ')">' + t[1] + '</a>';
    }).join('');
    document.getElementById('help-tab-keys').textContent = TABS.map(function (t) { return t[2]; }).concat(',').join(' ');
    document.getElementById('help-tab-names').textContent = 'Go to ' + TABS.map(function (t) { return t[1]; }).concat('Settings').join(', ');
  }
  var SCREENS = {};   // filled by each screen file through addScreen
  // Old links keep working: these hash prefixes moved (Session became Day, inside Stats).
  // Stats was three sections (Today, Progress, Log); their links land on the one page, #log on the zetamac form.
  // Road to 60, Finance and Matrices live inside Train now.
  var MOVED = { road: 'train/arith/road', finance: 'train/fin', matrices: 'train/tricks/matrices', session: 'stats/day', progress: 'stats', log: 'stats/add', 'stats/session': 'stats/day', 'stats/review': 'stats/facts', review: 'stats/facts', drill: 'stats/facts',
    'stats/progress': 'stats', 'stats/log': 'stats/add' };

  function canonical(hash) {
    var parts = hash.split('/'), two = parts.slice(0, 2).join('/');
    if (MOVED[two]) return [MOVED[two]].concat(parts.slice(2)).join('/');
    if (MOVED[parts[0]]) return [MOVED[parts[0]]].concat(parts.slice(1)).join('/');
    return hash;
  }

  function go(name, arg) {
    var h = '#' + canonical(name + (arg ? '/' + arg : ''));
    if (location.hash === h) route(); else location.hash = h;
  }
  // Update the hash for in-page state without re-rendering or scrolling.
  function setHash(name, arg) { history.replaceState(null, '', '#' + canonical(name + (arg ? '/' + arg : ''))); drawn = location.hash; }

  function route() {
    if (Game.active) return;
    kit.screenKeys = null;
    var tip = document.querySelector('.chart-tip'); if (tip) tip.hidden = true;
    var hash = location.hash.slice(1), moved = canonical(hash);
    if (moved !== hash) history.replaceState(null, '', '#' + moved);
    drawn = location.hash;
    var parts = moved.split('/'), name = parts[0] || HOME;
    if (!SCREENS[name]) name = HOME;
    if (expected && name !== expected.screen) expected = null;   // wandered off: the next round is not a session round
    // A screen with unsaved work (a Finance practice session) saves it before the next screen draws.
    if (leaveHook) { var leave = leaveHook; leaveHook = null; leave(); }
    Array.prototype.forEach.call(document.querySelectorAll('nav a, #settings-link'), function (a) {
      if (a.getAttribute('href') === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (name === 'play') ui.sel = null; // fresh default selection each visit
    if (name === 'learn') ui.lesson = parts[1] || null;
    ui.parts = parts;
    if (name === 'stats') statsRoute(parts);
    SCREENS[name]();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    window.scrollTo(0, 0);
  }

  function setHelp(open) {
    document.getElementById('help').hidden = !open;
    if (open) document.getElementById('help-close').focus();
  }

  function onKey(e) {
    // defaultPrevented: a control already used the key (arrows on a focused chart must not also switch days).
    if (Game.active || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    // A quick second key (Esc, Esc) must reach the page the address already names, not the one still drawn.
    if (location.hash !== drawn) route();
    var t = e.target, tag = t.tagName, type = (t.type || '').toLowerCase();
    if (!document.getElementById('help').hidden) {
      if (e.key === 'Escape' || e.key === '?') { e.preventDefault(); setHelp(false); }
      return;
    }
    var typing = (tag === 'INPUT' && ['checkbox', 'radio', 'button', 'submit', 'file'].indexOf(type) < 0) || tag === 'TEXTAREA' || tag === 'SELECT';
    if (typing) { if (e.key === 'Escape') t.blur(); return; }
    // Let Enter/Space activate a focused button, link or checkbox.
    if ((e.key === 'Enter' || e.key === ' ') && (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SUMMARY')) return;
    if (kit.screenKeys && kit.screenKeys(e) === true) { e.preventDefault(); return; }
    // E opens Stats on today (G and L opened Stats sections that are gone).
    // C, Q, N, A and X are the keys of the older layout: they still go to the same content.
    var map = { x: ['train', 'tricks/matrices'], c: ['train', 'arith/road'], q: ['train', 'fin'], n: ['learn'], a: ['stats'], ',': ['settings'] };
    TABS.forEach(function (t) { map[t[2].toLowerCase()] = [t[0]]; });
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (map[k]) { e.preventDefault(); go(map[k][0], map[k][1]); }
    else if (k === 'e') { e.preventDefault(); go('stats', 'day/' + todayKey()); }
    else if (e.key === '?') { e.preventDefault(); setHelp(true); }
    else if (k === 'i') { e.preventDefault(); toggleTheme(); }
  }

  // ---------- theme ----------

  function applyTheme() {
    var t = data.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
    // Keep the browser chrome colour in step with a forced theme.
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    Array.prototype.forEach.call(metas, function (m) {
      if (t === 'light' || t === 'dark') { m.setAttribute('content', t === 'dark' ? '#000000' : '#ffffff'); m.removeAttribute('media'); }
    });
  }
  function isDark() {
    var t = data.settings.theme;
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function toggleTheme() {
    data.settings.theme = isDark() ? 'light' : 'dark';
    applyTheme(); save();
    announce(isDark() ? 'Dark theme' : 'Light theme');
    if ((location.hash.slice(1).split('/')[0] || HOME) === 'settings' && !main.querySelector('.end')) renderSettings();
  }

  var ROAD_DRILLS = ['comp', 'carry', 'borrow', 'cross', 'mult', 'acc'];
  // ---------- Today (one day analysed; the code calls a day of practice a session) ----------

  function pct(x) { return x === null || x === undefined ? '–' : Math.round(x * 100) + '%'; }
  function dsec(ms) { return ms === null || ms === undefined ? '–' : (ms >= 0 ? '+' : '−') + (Math.abs(ms) / 1000).toFixed(1) + ' s'; }

  // Data that arrived from another device: store it and redraw, unless a round is being played.
  function replaceData(d) {
    assign(d);
    var box = document.getElementById('app-alert');
    box.hidden = Store.save(data);
    if (!box.hidden) box.textContent = 'Your last change could not be saved in this browser. Export your data in Settings to keep a copy.';
    applyTheme();
    if (!Game.active) route();
  }

  // ---------- init ----------

  function init(d) {
    main = document.getElementById('main');
    drawTabs();
    assign(d);
    applyTheme();
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    document.getElementById('help-btn').addEventListener('click', function () { setHelp(true); });
    // Tabs too: a plain link to the address already shown does nothing, yet that page may be showing a round's end screen.
    document.querySelector('nav[aria-label="Main"]').addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); go(a.getAttribute('href').slice(1));
    });
    // The logo always goes home, even from home itself (a plain link to the same hash does nothing).
    document.querySelector('.brand').addEventListener('click', function (e) { e.preventDefault(); go(HOME); });
    document.getElementById('help-close').addEventListener('click', function () { setHelp(false); });
    // Skip link: focus the content without touching the hash router.
    document.getElementById('skip-link').addEventListener('click', function (e) { e.preventDefault(); main.focus(); });
    window.addEventListener('hashchange', function () { if (location.hash !== drawn) route(); });
    document.addEventListener('keydown', onKey);
    route();
    if (AT.Sync) {
      AT.Sync.onChange(onSyncChange);
      AT.Sync.init({ getData: function () { return data; }, replaceData: replaceData });
    }
  }

  // ---------- for screens defined in other files ----------

  // The layout helpers and app services another screen file needs, so it looks and behaves like the rest.
  var kit = {
    data: function () { return data; }, main: function () { return main; }, parts: function () { return ui.parts || []; },
    esc: esc, $: $, $$: $$, save: save, announce: announce, go: go, setHash: setHash, route: route,
    pageHead: pageHead, section: section, stats: stats, facts: facts, keys: keys, frow: frow,
    sec: sec, pct: pct, plural: plural, f1: f1, label: label, todayKey: todayKey, fmtDate: fmtDate, seed: seed,
    setKeys: function (fn) { kit.screenKeys = fn; }, screenKeys: null,
    bind: function (fn) { binds.push(fn); }, assign: assign, ui: ui, openScreen: openScreen, expectRound: expectRound, addRound: addRound, takeContinue: takeContinue, backupNote: backupNote,
    onLeave: function (fn) { leaveHook = fn; },
    logModes: logModes,
    THRESHOLDS: THRESHOLDS,
    OP_SYM: OP_SYM,
    OP_NAME: OP_NAME,
    signed: signed,
    fmtDay: fmtDay,
    applyTheme: applyTheme,
    ROAD_DRILLS: ROAD_DRILLS,
    dsec: dsec
  };
  // The one place the data object is replaced (first load, import, sync): every screen file is told.
  function assign(d) { data = AT.data = d; binds.forEach(function (fn) { fn(data, main); }); }
  // A round started by Today carries its tag, and brings you back there when it is saved.
  var expected = null, continuing = false;
  // True once, on the end screen of a net round that belongs to today's session.
  function takeContinue() { var c = continuing; continuing = false; return c; }
  function expectRound(tag, screen) { expected = tag ? { tag: tag, screen: screen } : null; }
  // Every finished round goes through here (then save()).
  // `free` marks a round started on Play: it is never Today's, and never "extra".
  function addRound(round, free) {
    if (free && !expected) { continuing = false; data.rounds.push(round); return; }
    var tag = expected ? expected.tag : null;
    expected = null;
    AT.Today.stamp(round, data.rounds, tag);
    // A net round shows its end screen first (Enter there continues); the others go straight back to Today.
    continuing = !!tag && S.isNet(round);
    if (tag && !continuing) setTimeout(function () { go('today'); }, 0);
    data.rounds.push(round);
  }
  // Ask for a backup once there is something worth keeping. (Old saves hold seeded zetamac rounds: not yours.)
  function backupNote() {
    var st = data.settings, own = data.rounds.filter(function (r) { return r.id.indexOf('seed-') !== 0; }).length;
    if (kit.signedIn && kit.signedIn()) return '';
    if (st.lastExport) {
      var days = Math.floor((Date.now() - Date.parse(st.lastExport)) / 86400000);
      return days >= 7 ? '<p class="notice quiet">Your last backup is ' + days + ' days old. Export a new one in Settings.</p>' : '';
    }
    return own >= 10 ? '<p class="notice quiet">You have ' + own + ' rounds and no backup yet. Export one in Settings.</p>' : '';
  }
  function addScreen(name, render) { SCREENS[name] = render; }
  // Train shows some screens inside itself: `parts` is what that screen reads as its own route.
  function openScreen(name, parts) { ui.parts = parts; SCREENS[name](); }

  AT.UI = { init: init, addScreen: addScreen, kit: kit };
})();
