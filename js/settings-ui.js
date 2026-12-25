/*
 * settings-ui.js — Settings, backup and the account section.
 * Shared helpers come from AT.UI.kit (ui.js). `data` and `main` are kept current by K.bind: never cache them elsewhere.
 */
(function () {
  'use strict';
  var AT = window.AT;
  var G = AT.Generator, S = AT.Stats, P = AT.Progression, Store = AT.Storage, C = AT.Charts, Game = AT.Game, CO = AT.Coach;
  var K = AT.UI.kit, ui = K.ui;
  var data, main;
  K.bind(function (d, m) { data = d; main = m; });
  var esc = K.esc, $ = K.$, $$ = K.$$, save = K.save, announce = K.announce, todayKey = K.todayKey, sec = K.sec, label = K.label, plural = K.plural, fmtDate = K.fmtDate, pageHead = K.pageHead, section = K.section, facts = K.facts, frow = K.frow, applyTheme = K.applyTheme;

  // ---------- Settings ----------

  function renderSettings() {
    var st = data.settings, h = [pageHead('Settings', 'Changes save automatically.')];
    if (AT.Sync && AT.Sync.configured()) h.push(section('Account', '<div id="account">' + accountHtml() + '</div>', null, 'settings-account'));
    h.push(section('Appearance', '<div class="form">' + frow('Theme', ['system', 'light', 'dark'].map(function (t) {
      return '<label><input type="radio" name="theme" value="' + t + '"' + (st.theme === t ? ' checked' : '') + '>' + { system: 'Same as system', light: 'Light', dark: 'Dark' }[t] + '</label>';
    }).join(''), 'Press T anywhere to switch light and dark.') + '</div>'));

    h.push(section('Rounds', '<div class="form">' +
      frow('Countdown', '<label><input type="checkbox" id="cd" name="countdown"' + (st.countdown ? ' checked' : '') + '>Count 3, 2, 1 before each round</label>') +
      frow('Road to 60 hints', '<label><input type="checkbox" id="hints" name="hints"' + (st.coach.hints ? ' checked' : '') + '>Show the method after 5 seconds in Road to 60 drills</label>') +
      frow('Current step', '<select id="step" name="step"><option value="">Automatic</option>' + P.STEPS.map(function (s) {
        return '<option value="' + s.id + '"' + (st.stepOverride === s.id ? ' selected' : '') + '>Step ' + s.n + ': ' + esc(s.name) + ', ' + esc(s.desc) + '</option>';
      }).join('') + '</select>', 'Automatic moves you on after 3 qualifying days in a row.', 'step') +
      frow('Interview sim penalty', '<input type="number" id="neg" name="penalty" autocomplete="off" min="0" max="5" step="0.25" value="' + st.negMark + '">',
        'Points you lose for a wrong answer. Skips cost 0.', 'neg') +
      '</div>'));

    h.push(section('Backup', '<div class="form">' +
      frow('Export', '<button type="button" id="export" class="primary">Export JSON</button>',
        'You have ' + plural(data.rounds.length, 'round') + ' in ' + plural(S.sessionDays(data.rounds).length, 'day') + '. Last export: ' +
        (st.lastExport ? esc(fmtDate(st.lastExport)) : 'never') + '.') +
      frow('Import', '<input type="file" id="import" name="import" accept=".json,application/json">', 'You see what the file contains, then choose to replace or merge.', 'import') +
      frow('Report', '<button type="button" id="copy">Copy report for Claude</button>',
        '<span id="copy-st" aria-live="polite">Your rules, days, weak facts and latest day as text, to paste into a chat.</span>') +
      '</div><label class="sr-only" for="summary">Report for Claude</label><textarea id="summary" readonly hidden></textarea>' +
      '<div id="import-preview" aria-live="polite"></div>'));

    h.push(section('Reset all data', '<div class="form">' +
      frow('Type RESET to confirm', '<input id="reset-txt" name="reset-confirm" autocomplete="off" spellcheck="false" placeholder="RESET" style="width:10em">' +
        '<button type="button" id="reset" disabled>Reset all data</button>',
        signedIn() ? 'Deletes every round and setting in this browser and in your account, on every device. Export first.'
          : 'Deletes every round and setting in this browser. Export first.', 'reset-txt') + '</div>'));
    main.innerHTML = h.join('');
    bindAccount();

    $$('input[name="theme"]').forEach(function (r) {
      r.addEventListener('change', function () { st.theme = r.value; applyTheme(); save(); });
    });
    $('#cd').addEventListener('change', function () { st.countdown = this.checked; save(); });
    $('#copy').addEventListener('click', function () {
      var text = P.summary(data), ta = $('#summary'), stEl = $('#copy-st');
      ta.value = text; ta.hidden = false;
      function fallback() {
        ta.focus(); ta.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        stEl.textContent = ok ? 'Copied.' : 'Copying is blocked here. Select the text below and copy it with Ctrl+C.';
        ta.blur();
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { stEl.textContent = 'Copied ' + plural(text.split('\n').length, 'line') + '. Paste it into your chat.'; }, fallback);
      } else fallback();
    });
    $('#hints').addEventListener('change', function () { st.coach.hints = this.checked; save(); });
    $('#step').addEventListener('change', function () { st.stepOverride = this.value || null; save(); });
    $('#neg').addEventListener('change', function () { var v = parseFloat(this.value); st.negMark = isFinite(v) && v >= 0 ? v : 1; save(); });

    $('#export').addEventListener('click', function () {
      st.lastExport = new Date().toISOString();
      save();
      var blob = new Blob([Store.serialize(data)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '103-' + todayKey() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      renderSettings();
      announce('Exported. The file is in your downloads.');
    });

    $('#import').addEventListener('change', function () {
      var file = this.files[0], box = $('#import-preview');
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var inc = Store.parseBackup(String(reader.result));
          ui.importPending = inc;
          box.innerHTML = '<div class="notices"><p class="notice">This file has ' + plural(inc.rounds.length, 'round') + ' in ' + plural(S.sessionDays(inc.rounds).length, 'day') +
            '. Replace your data with it, or merge it into your data?</p></div>' +
            '<div class="row"><button type="button" id="imp-replace" class="primary">Replace my data</button><button type="button" id="imp-merge">Merge</button><button type="button" id="imp-cancel">Cancel</button></div>';
          $('#imp-replace').addEventListener('click', function () { setData(ui.importPending, 'Replaced'); });
          $('#imp-merge').addEventListener('click', function () { setData(Store.merge(data, ui.importPending), 'Merged'); });
          $('#imp-cancel').addEventListener('click', function () { ui.importPending = null; renderSettings(); });
          $('#imp-replace').focus();
        } catch (err) {
          box.innerHTML = '<p class="err">' + esc(err.message) + ' Choose a file exported from this app.</p>';
        }
      };
      reader.readAsText(file);
    });

    $('#reset-txt').addEventListener('input', function () { $('#reset').disabled = this.value !== 'RESET'; });
    $('#reset').addEventListener('click', function () {
      setData(Store.defaults(), 'Reset');
    });
  }

  function setData(d, verb) {
    ui.importPending = null;
    K.assign(d);   // every screen file gets the new object; assigning here would leave the others on the old one
    save(); applyTheme();
    renderSettings();
    var msg = verb + '. You now have ' + plural(data.rounds.length, 'round') + '.';
    var box = $('#import-preview'); if (box) box.innerHTML = '<div class="notices"><p class="notice">' + esc(msg) + '</p></div>';
  }

  // ---------- account sync ----------

  var SYNC_LABEL = { syncing: 'Syncing…', synced: 'Synced', offline: 'Offline, will sync', error: 'Sync failed, retrying', choose: 'Sync paused' };
  var SIGNED_IN = { syncing: 1, synced: 1, offline: 1, error: 1 };
  var timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });

  function syncInfo() { return AT.Sync ? AT.Sync.info() : { status: 'off' }; }
  function signedIn() { return !!SIGNED_IN[syncInfo().status]; }

  function accountHtml() {
    var info = syncInfo(), s = info.status;
    if (!AT.Sync.supported()) {
      return '<p class="sec-intro">Open the published site to sign in. Here, your progress is saved in this browser only.</p>';
    }
    if (s === 'off') return '<p class="sec-intro">Connecting…</p>';
    if (s === 'unavailable') return '<p class="sec-intro">Sign-in could not load. Check your connection and reload the page. Your progress is still saved in this browser.</p>';
    if (s === 'choose') {
      var a = info.adoption;
      return '<div class="notices"><p class="notice strong">This browser has ' + plural(a.local, 'round') + ' and your account has ' + plural(a.remote, 'round') +
        '. Add this browser’s rounds to your account?</p></div>' +
        '<div class="row"><button type="button" id="acct-merge" class="primary">Add them to my account</button>' +
        '<button type="button" id="acct-account">Use only my account’s rounds</button></div>' +
        '<p class="small mid">The second choice removes the ' + plural(a.local, 'round') + ' from this browser. Export them first if they are someone else’s.</p>';
    }
    if (s === 'signedOut') {
      return '<form id="acct-form" class="inline-form">' +
        '<label class="field grow" for="acct-email">Email<input type="email" id="acct-email" name="email" autocomplete="email" spellcheck="false" required placeholder="you@example.com…"></label>' +
        '<button type="submit" class="primary">Send sign-in link</button></form>' +
        '<p id="acct-msg" class="small" aria-live="polite">Optional. Sign in and your progress follows you to any device. No password: you get a link by email. ' +
        'See <a href="privacy.html">what is stored</a>.</p>';
    }
    return '<dl class="facts"><div><dt>Signed in as</dt><dd>' + esc(info.email || '') + '</dd></div>' +
      '<div><dt>Status</dt><dd>' + esc(SYNC_LABEL[s]) + '</dd></div>' +
      '<div><dt>Last synced</dt><dd>' + (info.lastSynced ? esc(timeFmt.format(info.lastSynced)) : 'Not yet') + '</dd></div></dl>' +
      (info.error && s === 'error' ? '<p class="err" aria-live="polite">' + esc(info.error) + '</p>' : '') +
      '<div class="row"><button type="button" id="acct-sync">Sync now</button><button type="button" id="acct-out">Sign out</button>' +
      '<button type="button" id="acct-delete" class="link">Delete my account</button></div>' +
      '<p id="acct-msg" class="small mid" aria-live="polite">Signing out keeps a copy in this browser.</p>';
  }

  function bindAccount() {
    var box = $('#account');
    if (!box) return;
    function msg(t) { var m = $('#acct-msg'); if (m) m.textContent = t; }
    var form = $('#acct-form');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#acct-email').value.trim(), btn = form.querySelector('button');
      btn.disabled = true;
      AT.Sync.signIn(email).then(function () {
        msg('Check your email for a sign-in link and open it in this browser.');
      }, function (err) {
        btn.disabled = false;
        msg('The link could not be sent: ' + (err && err.message ? err.message : 'unknown error') + '. Check the address and try again.');
      });
    });
    var on = function (id, fn) { var b = $(id); if (b) b.addEventListener('click', fn); };
    on('#acct-merge', function () { AT.Sync.adopt('merge'); });
    on('#acct-account', function () { AT.Sync.adopt('account'); });
    on('#acct-sync', function () { AT.Sync.syncNow(); });
    on('#acct-out', function () { AT.Sync.signOut(); });
    on('#acct-delete', function () {
      if (!confirm('Delete your account and every round stored in it? This browser keeps its copy.')) return;
      AT.Sync.deleteAccount().then(function () { announce('Account deleted.'); }, function (err) { msg('Could not delete the account: ' + (err && err.message) + '.'); });
    });
  }

  function onSyncChange() {
    var info = syncInfo(), el = document.getElementById('sync-status');
    el.hidden = !SYNC_LABEL[info.status];
    el.textContent = SYNC_LABEL[info.status] || '';
    var box = $('#account');
    // Don't redraw while someone is typing their email.
    if (box && !(document.activeElement && document.activeElement.id === 'acct-email')) { box.innerHTML = accountHtml(); bindAccount(); }
  }

  K.renderSettings = renderSettings;
  K.signedIn = signedIn;
  K.onSyncChange = onSyncChange;
  AT.UI.addScreen('settings', renderSettings);
})();
