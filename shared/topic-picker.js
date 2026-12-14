/* Semester exam topic picker and topic practice for every game.
   Data: shared/topics/topics.js (window.FSG_TOPIC_DATA, built from shared/topics/*.json).
   Stores only the chosen topic id in localStorage ("fsg-topic"). No tracking, no network calls.
   Topic checks are practice only: they never add or remove points. */
(function (w, d) {
  'use strict';
  if (w.FSGTopics) return;
  var DATA = w.FSG_TOPIC_DATA || { index: { courses: [], topics: [] }, topics: {} };
  var KEY = 'fsg-topic', subs = [];
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var IDX = DATA.index.topics || [];
  function exists(id) { return id === 'all' || !!DATA.topics[id]; }
  function current() { var v = lsGet(KEY); return v && exists(v) ? v : 'all'; }
  function title(id) { if (id === 'all') return 'All topics'; var t = DATA.topics[id]; return t ? t.title : 'All topics'; }
  function courseOf(id) { var t = DATA.topics[id]; return t ? (t.course === 'fs1' ? 'Forensic Science 1' : 'Forensic Science 2') : ''; }
  function set(id) { if (!exists(id)) id = 'all'; if (id === current()) return; lsSet(KEY, id); bag = []; subs.forEach(function (f) { try { f(id); } catch (e) {} }); sync(); }
  function onChange(f) { subs.push(f); }
  function topicsFor(id) { if (id === 'all' || !DATA.topics[id]) return IDX.map(function (t) { return DATA.topics[t.id]; }).filter(Boolean); return [DATA.topics[id]]; }
  function pool(id) { var out = []; topicsFor(id || current()).forEach(function (t) { t.items.forEach(function (it) { out.push({ it: it, t: t }); }); }); return out; }
  function facts(id) { var out = []; topicsFor(id || current()).forEach(function (t) { t.facts.forEach(function (f) { out.push({ f: f, t: t }); }); }); return out; }
  /* Turn any item into a multiple choice question: {q, opts, ans, explain, topic, id} */
  function toMC(e, prefer) {
    var it = e.it, t = e.t, q, right, wrong = [], opts, ans;
    if (it.type === 'mc') { q = it.q; right = it.choices[it.answer]; wrong = it.choices.filter(function (c, i) { return i !== it.answer; }); }
    else if (it.type === 'tf') { return { q: 'True or false? ' + it.q, opts: ['True', 'False'], ans: it.answer ? 0 : 1, explain: it.explain, topic: t.title, tid: t.id, id: it.id }; }
    else if (it.type === 'term') {
      var terms = t.items.filter(function (x) { return x.type === 'term' && x.term !== it.term; });
      if (prefer === 'short' || Math.random() < 0.6) { q = 'Which term matches: ' + it.def; right = it.term; wrong = shuffle(terms).slice(0, 3).map(function (x) { return x.term; }); }
      else { q = 'What does "' + it.term + '" mean?'; right = it.def; wrong = shuffle(terms).slice(0, 3).map(function (x) { return x.def; }); }
    } else if (it.type === 'match') {
      var p = pick(it.pairs); q = it.q + ' ' + p[0] + ' goes with...'; right = p[1];
      wrong = shuffle(it.pairs.filter(function (x) { return x[1] !== p[1]; })).slice(0, 3).map(function (x) { return x[1]; });
    }
    opts = shuffle([right].concat(wrong.slice(0, 3))); ans = opts.indexOf(right);
    return { q: q, opts: opts, ans: ans, explain: it.explain, topic: t.title, tid: t.id, id: it.id };
  }
  var bag = [];
  function nextMC(opt) {
    opt = opt || {};
    var P = pool().filter(function (e) { return !opt.noTF || e.it.type !== 'tf'; });
    if (!P.length) return null;
    if (!bag.length) bag = shuffle(P);
    var e = bag.pop();
    return toMC(e, opt.prefer);
  }
  function fact() { var F = facts(); var e = F.length ? pick(F) : null; return e ? { text: e.f, topic: e.t.title } : null; }
  /* ---------- styles ---------- */
  var css = '.fsg-tp{margin:0 0 12px;padding:10px 12px;border:2px solid #4a4250;border-radius:10px;background:#16121f;color:#f3eefc;font:15px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.fsg-tp label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-weight:700}.fsg-tp select{font:inherit;font-weight:600;padding:6px 8px;border-radius:8px;border:2px solid #7EC8E3;background:#fff;color:#0A0C0F;max-width:100%}' +
    '.fsg-tp small{display:block;color:#bdb4d6;margin-top:4px;font-weight:400}' +
    '.fsg-tpq{margin:0 0 12px;padding:12px;border:2px solid #4a4250;border-radius:10px;background:#1d1828;color:#f3eefc;font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.fsg-tpq h3{margin:0 0 4px;font-size:16px;color:#7EC8E3}.fsg-tpq .tpq-meta{font-size:12px;color:#bdb4d6;margin:0 0 6px;text-transform:uppercase;letter-spacing:.04em}.fsg-tpq p{margin:0 0 8px;color:#f3eefc}' +
    '.fsg-tpq .tpq-opts{display:grid;gap:6px}.fsg-tpq button{font:inherit;text-align:left;padding:8px 10px;border-radius:8px;border:2px solid #4a4250;background:#2a2340;color:#fff;cursor:pointer;min-height:40px}' +
    '.fsg-tpq button:hover:not([disabled]){border-color:#7EC8E3}.fsg-tpq button.ok{background:#1E7A2A;border-color:#5BFF6A}.fsg-tpq button.bad{background:#7A1E2B;border-color:#FF6A7A}.fsg-tpq button[disabled]{cursor:default;opacity:.95}' +
    '.fsg-tpq .tpq-why{margin-top:8px;padding:8px 10px;border-radius:8px;background:#2a2430;border:1px solid #4a4250}.fsg-tpq .tpq-next{margin-top:8px;background:#7EC8E3;color:#0A0C0F;font-weight:700;border-color:#7EC8E3;text-align:center}' +
    '.fsg-tp-modal{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(6,4,14,.9);overflow:auto}' +
    '.fsg-tp-modal .fsg-tpq{max-width:520px;width:100%;margin:0;max-height:100%;overflow:auto;font-size:14px}.fsg-tp-fact{font-size:14px}.fsg-tp-fact b{color:#7EC8E3}';
  function addCss() { if (d.getElementById('fsg-tp-css')) return; var s = d.createElement('style'); s.id = 'fsg-tp-css'; s.textContent = css; d.head.appendChild(s); }
  /* ---------- picker ---------- */
  var pickers = [];
  function optionsHtml() {
    var h = '<option value="all">All topics</option>';
    (DATA.index.courses || []).forEach(function (c) {
      var list = IDX.filter(function (t) { return t.course === c.id; });
      if (!list.length) return;
      h += '<optgroup label="' + esc(c.title) + '">' + list.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.title) + '</option>'; }).join('') + '</optgroup>';
    });
    return h;
  }
  function picker(el, note) {
    addCss();
    var box = d.createElement('div'); box.className = 'fsg-tp'; box.setAttribute('data-fsg-topic-picker', '');
    box.innerHTML = '<label>Semester exam topic <select aria-label="Semester exam topic">' + optionsHtml() + '</select></label><small>' + esc(note || 'Questions and study cards in this game come from the topic you pick. Practice only: topic checks never change your score.') + '</small>';
    var sel = box.querySelector('select'); sel.value = current();
    sel.addEventListener('change', function () { set(sel.value); sel.blur(); });
    el.appendChild(box); pickers.push(sel); return box;
  }
  function sync() { pickers.forEach(function (s) { s.value = current(); }); }
  /* ---------- practice question card ---------- */
  function card(el, opt) {
    addCss(); opt = opt || {};
    var box = d.createElement('div'); box.className = 'fsg-tpq'; box.setAttribute('aria-live', 'polite');
    function render() {
      var m = nextMC(opt); if (!m) { box.innerHTML = '<p>No topic questions found.</p>'; return; }
      box.innerHTML = '<h3>' + esc(opt.heading || 'Topic check') + '</h3><div class="tpq-meta">' + esc(m.topic) + ' &middot; practice, no points</div><p class="tpq-q">' + esc(m.q) + '</p><div class="tpq-opts">' +
        m.opts.map(function (o, i) { return '<button type="button" data-tpi="' + i + '">' + (i + 1) + '. ' + esc(o) + '</button>'; }).join('') + '</div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-tpi]'), function (b) {
        b.addEventListener('click', function () {
          var i = +b.getAttribute('data-tpi'), ok = i === m.ans;
          Array.prototype.forEach.call(box.querySelectorAll('[data-tpi]'), function (x) { x.disabled = true; var j = +x.getAttribute('data-tpi'); if (j === m.ans) x.classList.add('ok'); else if (x === b) x.classList.add('bad'); });
          var why = d.createElement('div'); why.className = 'tpq-why'; why.innerHTML = '<b>' + (ok ? 'Correct.' : 'Answer: ' + esc(m.opts[m.ans]) + '.') + '</b> ' + esc(m.explain || ''); box.appendChild(why);
          var nx = d.createElement('button'); nx.type = 'button'; nx.className = 'tpq-next'; nx.textContent = opt.doneText || 'Next question';
          nx.addEventListener('click', function () { if (opt.done) opt.done(ok); else render(); }); box.appendChild(nx);
          try { nx.focus({ preventScroll: true }); } catch (e) {}
          if (opt.answered) opt.answered(ok);
        });
      });
    }
    render(); onChange(function () { if (!opt.modal) render(); });
    el.appendChild(box); return { el: box, next: render };
  }
  /* ---------- checkpoint over an arcade screen (game is paused while it shows) ---------- */
  function checkpoint(host, done) {
    addCss();
    var ov = d.createElement('div'); ov.className = 'arc-modal fsg-tp-modal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Topic check');
    if (host && getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var closed = false;
    function close() { if (closed) return; closed = true; d.removeEventListener('keydown', key, true); ov.remove(); var cv = host && host.querySelector('canvas'); if (cv) try { cv.focus({ preventScroll: true }); } catch (e) {} if (done) done(); }
    function key(e) {
      var m = /^(Digit|Numpad)([1-4])$/.exec(e.code);
      if (m) { var b = ov.querySelector('[data-tpi="' + (+m[2] - 1) + '"]:not([disabled])'); if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } return; }
      if ((e.code === 'Enter' || e.code === 'Space') && d.activeElement && ov.contains(d.activeElement)) return;
      if (e.code === 'Enter' || e.code === 'Space') { var n = ov.querySelector('.tpq-next'); if (n) { e.preventDefault(); e.stopPropagation(); n.click(); } }
    }
    d.addEventListener('keydown', key, true);
    card(ov, { heading: 'Topic check (game paused)', doneText: 'Back to the game', done: close, modal: true, prefer: 'short' });
    (host || d.body).appendChild(ov);
    var f = ov.querySelector('[data-tpi]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
    return { close: close };
  }
  /* ---------- arcade games: checkpoints between rounds ---------- */
  var FIRST = 30, EVERY = 45, factEl = null;
  function showFact() { if (!factEl) return; var f = fact(); factEl.innerHTML = f ? '<b>' + esc(f.topic) + ':</b> ' + esc(f.text) : ''; }
  function wrapArcade() {
    var A = w.FSGArcade; if (!A || !A.run || A.__topics) return; A.__topics = true;
    var run0 = A.run;
    A.run = function (def) {
      if (def && def.update && !def.__topics) {
        def.__topics = true;
        var up = def.update, st = def.start, open = false, nextAt = FIRST;
        def.start = function (g) { open = false; nextAt = FIRST; return st ? st.apply(this, arguments) : undefined; };
        def.update = function (g, dt) {
          if (open) return;
          if (g.t >= nextAt && g.lives > 0) {
            var S = g.S, safe = !S || S.ph == null || (S.ph !== 'rev' && S.t === 0); /* quiz games: only at the start of a new round */
            if (safe) {
              open = true;
              var cv = d.getElementById('arc-canvas'), host = cv && (cv.closest('.arc-screen') || cv.parentNode);
              checkpoint(host, function () { open = false; nextAt = g.t + EVERY; showFact(); });
              return;
            }
          }
          return up.apply(this, arguments);
        };
      }
      return run0.apply(this, arguments);
    };
  }
  /* ---------- Forensic Case File: same number of questions per difficulty, same scoring ---------- */
  var ORIG = null;
  function applyCases() {
    var C = w.FSGCASES; if (!C) return;
    if (!ORIG) ORIG = C.slice();
    var id = current();
    C.length = 0;
    if (id === 'all') { ORIG.forEach(function (c) { C.push(c); }); return; }
    var counts = {}; ORIG.forEach(function (c) { counts[c.d] = (counts[c.d] || 0) + 1; });
    var P = shuffle(pool(id).filter(function (e) { return e.it.type !== 'tf'; })), k = 0;
    Object.keys(counts).forEach(function (df) {
      for (var i = 0; i < counts[df]; i++) {
        var m = toMC(P[k++ % P.length]), fs = DATA.topics[id].facts;
        C.push({ id: 'topic-' + m.id + '-' + df + i, d: df, title: 'Topic check: ' + m.topic, scene: 'Semester exam review, ' + courseOf(id) + '. Use what you learned in this unit.',
          ev: [['Study card', pick(fs)]], q: m.q, opts: m.opts, a: m.ans, why: m.explain });
      }
    });
  }
  function hookCaseFile() {
    if (!w.FSGCASES || !w.FSGA || !w.FSGA.Game || w.FSGA.Game.__topics) return;
    var G = w.FSGA.Game, s0 = G.prototype.start; G.__topics = true;
    G.prototype.start = function () { if (this.id === 'case-file') applyCases(); return s0.apply(this, arguments); };
    onChange(function () { var b = d.querySelector('.ga-diff button[aria-pressed="true"]'); if (b) b.click(); });
  }
  /* ---------- auto mount into <div id="fsg-topics"> ---------- */
  function mount() {
    var el = d.getElementById('fsg-topics'); if (!el || el.__done) return; el.__done = true;
    picker(el, el.getAttribute('data-note') || undefined);
    if (el.hasAttribute('data-panel')) {
      var c = card(el, { heading: el.getAttribute('data-heading') || 'Topic check' });
      var sel = el.getAttribute('data-refresh'), tgt = sel && d.querySelector(sel);
      if (tgt && w.MutationObserver) { var was = tgt.hidden; new MutationObserver(function () { if (was && !tgt.hidden) c.next(); was = tgt.hidden; }).observe(tgt, { attributes: true, attributeFilter: ['hidden'] }); }
    }
    var side = d.querySelector('.arc-side');
    if (side) { var p = d.createElement('div'); p.className = 'arc-pnl fsg-tp-fact'; p.innerHTML = '<h3>Study card</h3><p data-fact></p><p class="arc-note" style="margin:6px 0 0">A topic check pauses the game about every 45 seconds. It never changes your score.</p>'; side.appendChild(p); factEl = p.querySelector('[data-fact]'); showFact(); onChange(showFact); }
  }
  w.FSGTopics = { data: DATA, list: function () { return IDX.slice(); }, current: current, set: set, title: title, onChange: onChange, pool: pool, toMC: toMC, nextMC: nextMC, fact: fact, picker: picker, card: card, checkpoint: checkpoint, mount: mount, applyCases: applyCases, esc: esc };
  wrapArcade(); hookCaseFile();
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mount); else mount();
})(window, document);
