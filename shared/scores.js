/* Shared leaderboard client. Sends only: game, score, 3 initials, grade, course level. No cookies, no ids. */
(function (w, d) {
  'use strict';
  var API = String(w.FSG_API || '').replace(/\/+$/, '');
  var BLOCK = 'ASS AZZ ARS BCH BJS BUM CNT COC COK CUM CUK DIK DIC DIX DMN FAG FAP FCK FGT FKN FKU FUC FUK FUQ FUX HOE HOR JAP JIZ JZZ KIK KKK KUM KYS LSD MFR MOF NAZ NGA NGR NIG NIP PCP PIS PNS POO PUS PUZ RAP SEX SHT SLT SMD SOB STD SUK TIT TWT VAG WAP WTF WHR XXX'.split(' ');
  var GRADES = [['freshman', 'Freshman'], ['sophomore', 'Sophomore'], ['junior', 'Junior'], ['senior', 'Senior']];
  var LEVELS = [['fs1', 'Forensic Science 1', 'FS1'], ['fs2', 'Forensic Science 2', 'FS2'], ['as', 'Advanced Studies', 'AS']];
  var tokens = {};
  function badIni(s) { s = String(s || '').toUpperCase(); return !/^[A-Z]{3}$/.test(s) || BLOCK.indexOf(s) >= 0; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function call(path, opt) {
    opt = opt || {}; opt.cache = 'no-store'; opt.credentials = 'omit'; opt.referrerPolicy = 'no-referrer';
    return fetch(API + path, opt).then(function (r) { return r.json().then(function (j) { j.status = r.status; return j; }); }).catch(function () { return { ok: false, status: 0, error: 'offline' }; });
  }
  function label(list, v, i) { for (var k = 0; k < list.length; k++) if (list[k][0] === v) return list[k][i || 1]; return ''; }
  var api = {
    enabled: !!API, BLOCK: BLOCK, GRADES: GRADES, LEVELS: LEVELS, badIni: badIni,
    gradeLabel: function (v) { return label(GRADES, v); }, levelShort: function (v) { return label(LEVELS, v, 2); },
    start: function (game) { if (!API) return Promise.resolve(); return call('/start?game=' + encodeURIComponent(game)).then(function (j) { if (j.ok) tokens[game] = j.t; }); },
    submit: function (game, score, ini, grade, level) {
      if (!API) return Promise.resolve({ ok: false, error: 'off' });
      return call('/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game: game, score: Math.round(score), initials: ini, grade: grade, level: level, t: tokens[game] || '' }) });
    },
    top: function (game, grade, level) {
      if (!API) return Promise.resolve([]);
      var q = '?game=' + encodeURIComponent(game) + (grade ? '&grade=' + grade : '') + (level ? '&level=' + level : '');
      return call('/top' + q).then(function (j) { return j.ok ? j.rows : null; });
    },
    /* Top 25 table with Grade and Course filters. el.dataset.games = "id1,id2" adds a difficulty picker (labels in data-labels). */
    renderBoard: function (el, game) {
      var games = (el.getAttribute('data-games') || '').split(',').filter(Boolean), labels = (el.getAttribute('data-labels') || '').split(',');
      var cur = games[0] || game;
      var h = '<div class="fsg-filters">';
      if (games.length) { h += '<label>Difficulty<select data-k="game">' + games.map(function (g, i) { return '<option value="' + esc(g) + '">' + esc(labels[i] || g) + '</option>'; }).join('') + '</select></label>'; }
      h += '<label>Grade<select data-k="grade"><option value="">All grades</option>' + GRADES.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('') + '</select></label>';
      h += '<label>Course<select data-k="level"><option value="">All courses</option>' + LEVELS.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('') + '</select></label></div><div data-out aria-live="polite"></div><p class="arc-note" style="margin:8px 0 0">This list stores only 3 initials, grade, course and score. No names.</p>';
      el.innerHTML = h;
      var out = el.querySelector('[data-out]'), busy = 0;
      function draw() {
        var s = {}; el.querySelectorAll('select').forEach(function (x) { s[x.getAttribute('data-k')] = x.value; });
        var g = s.game || cur, my = ++busy; out.innerHTML = '<p class="arc-empty">Loading...</p>';
        api.top(g, s.grade, s.level).then(function (rows) {
          if (my !== busy) return;
          if (rows === null) { out.innerHTML = '<p class="arc-empty">The Top 25 list could not load. Try again later.</p>'; return; }
          if (!rows.length) { out.innerHTML = '<p class="arc-empty">No scores here yet. Be the first.</p>'; return; }
          out.innerHTML = '<table class="arc-hs"><caption>Top ' + rows.length + '</caption><thead><tr><th>Rank</th><th>Initials</th><th>Grade</th><th>Course</th><th class="n">Score</th></tr></thead><tbody>' +
            rows.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.i) + '</td><td>' + esc(api.gradeLabel(r.g)) + '</td><td>' + esc(api.levelShort(r.l)) + '</td><td class="n">' + fmt(r.s) + '</td></tr>'; }).join('') + '</tbody></table>';
        });
      }
      el.querySelectorAll('select').forEach(function (x) { x.addEventListener('change', draw); });
      w.addEventListener('fsg-saved', draw);
      draw();
      return { refresh: draw, show: draw };
    },
    /* HTML save panel for non-canvas games. */
    savePanel: function (game, score, done) {
      var box = d.createElement('div'); box.className = 'fsg-save';
      var g = localStorage.getItem('fsg-arc-grade') || 'freshman', l = localStorage.getItem('fsg-arc-level') || 'fs1', ini = localStorage.getItem('fsg-arc-ini') || '';
      box.innerHTML = '<p><b>Save your score to the Top 25 list</b></p><label>Initials (3 letters)<input data-k="ini" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase;width:5em"></label>' +
        '<label>Grade<select data-k="grade">' + GRADES.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === g ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
        '<label>Course<select data-k="level">' + LEVELS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === l ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
        '<button type="button" class="ga-btn" data-k="save">Save score</button><p class="fsg-msg" aria-live="polite"></p>';
      var inp = box.querySelector('[data-k=ini]'); inp.value = /^[A-Z]{3}$/.test(ini) ? ini : '';
      var msg = box.querySelector('.fsg-msg'), btn = box.querySelector('[data-k=save]');
      inp.addEventListener('input', function () { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); });
      btn.addEventListener('click', function () {
        var s = inp.value.toUpperCase(), gr = box.querySelector('[data-k=grade]').value, lv = box.querySelector('[data-k=level]').value;
        if (badIni(s)) { msg.textContent = 'Please type 3 different letters for your initials.'; return; }
        btn.disabled = true; msg.textContent = 'Saving...';
        localStorage.setItem('fsg-arc-ini', s); localStorage.setItem('fsg-arc-grade', gr); localStorage.setItem('fsg-arc-level', lv);
        api.submit(game, score, s, gr, lv).then(function (j) {
          if (j.ok) { msg.textContent = 'Saved. Your rank on the Top 25 list: #' + j.rank + (j.rank > 25 ? ' (just outside the top 25)' : '') + '.'; w.dispatchEvent(new Event('fsg-saved')); }
          else { msg.textContent = j.status === 429 ? 'Too many tries. Wait a minute and save again.' : 'Could not save this score (' + (j.error || 'offline') + ').'; btn.disabled = false; }
          if (done) done(j);
        });
      });
      return box;
    }
  };
  w.FSGScores = api;
})(window, document);
