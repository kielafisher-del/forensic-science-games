/* Crime Scene Detective: storyline picker and engine for data-driven cases (cases/*.json, bundled in cases/cases.js).
   The original 412 Larkspur Lane burglary stays in story.js and game.js. Same scoring scale: 100 points per best choice plus an ending bonus.
   All cases are fictional and non-graphic. */
(function (w, d) {
  'use strict';
  var D = w.FSGCSD, CASES = w.FSGCSD_CASES || [], A = w.FSGA;
  if (!D || !A) return;
  var KEY = 'fsg-csd-story', BUILTIN = { id: 'larkspur', picker: '412 Larkspur Lane burglary (house)' };
  var BONUS = { exemplary: 300, solved: 200, weak: 50, careful: 50, slow: 50, chain: 0, contam: 0, wrong: 0 };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return A.esc(String(s == null ? '' : s)); }
  function byId(id) { for (var i = 0; i < CASES.length; i++) if (CASES[i].id === id) return CASES[i]; return null; }
  function choice() { var v = lsGet(KEY) || 'larkspur'; return v === 'random' || v === 'larkspur' || byId(v) ? v : 'larkspur'; }
  var C = null, S = null, view = null, g = null;
  /* {c.n} culprit name, {c.paint} culprit trait, {o1.n} {o2.n} other suspects, {sgt.n} the sergeant's pick */
  function fill(str) {
    return String(str || '').replace(/\{(c|o1|o2|sgt)\.([a-zA-Z0-9]+)\}/g, function (m, who, k) {
      var i = who === 'c' ? S.culprit : who === 'o1' ? (S.culprit + 1) % 3 : who === 'o2' ? (S.culprit + 2) % 3 : S.sgt, s = C.suspects[i];
      return k === 'n' ? s.n : (s.t && s.t[k] != null ? s.t[k] : m);
    });
  }
  function art(k) { try { return D.art ? D.art(k) : ''; } catch (e) { return ''; } }
  function evCount() { var n = 0, k; for (k in S.ev) if (S.ev[k]) n++; return n; }
  function kinds() { return Object.keys(C.evidence).length; }
  function chips() {
    var clean = S.contam === 0 && !S.chain && !S.flags.illegal;
    return '<div class="csd-chips"><span>Decision ' + (S.n + 1) + '</span><span>Evidence collected: ' + evCount() + ' of ' + kinds() + ' kinds</span><span class="' + (clean ? 'csd-ok' : 'csd-warn') + '">Scene integrity: ' + (clean ? 'clean' : 'at risk') + '</span></div>';
  }
  function stage(h) { g.stage.innerHTML = h; }
  function toTop() { try { w.scrollTo({ top: g.root.getBoundingClientRect().top + w.scrollY - 70 }); } catch (e) {} }
  function start(c) {
    C = c; S = { culprit: Math.floor(Math.random() * 3), sgt: Math.floor(Math.random() * 3), ev: {}, flags: {}, contam: 0, chain: false, n: 0, pick: null, lessons: [], good: 0, total: 0 };
    show(C.start);
  }
  function nextOf(nd) {
    var n = nd.next; if (!n) return null; if (typeof n === 'string') return n;
    var on = n['if'] && (S.flags[n['if']] || S[n['if']]); return on ? n.then : n['else'];
  }
  function optsFor(id) {
    var nd = C.nodes[id];
    if (nd.type === 'lab') {
      var o = C.suspects.map(function (s, i) { var ok = i === S.culprit; return { g: ok ? 'best' : 'bad', pts: ok ? 100 : 0, t: 'Name ' + s.n + ' as the person responsible.', fb: ok ? 'The lab results support ' + s.n + '.' : 'The lab results do not support ' + s.n + '. Conclusions should follow the evidence, not motive or opinion.', pick: i }; });
      o.push({ g: 'ok', pts: 30, t: 'Hold off. Ask for more testing before naming anyone.', fb: 'Being careful can be wise, but if the evidence is strong and well collected, it is enough to act.', pick: -1 });
      return o;
    }
    return nd.opts.map(function (o) {
      var x = { g: o.g, pts: o.pts, t: fill(o.t), fb: fill(o.fb), set: o.set };
      if (o.when) { var yes = String(C.suspects[S.culprit].t[o.when.trait]) === String(o.when.eq); x.g = yes ? 'best' : 'bad'; x.pts = yes ? 100 : 0; x.fb = fill(yes ? o.fbYes : o.fbNo); x.set = yes ? o.set : o.setNo; }
      return x;
    });
  }
  function labLines() {
    var out = [];
    Object.keys(C.evidence).forEach(function (k) { var e = C.evidence[k], v = S.ev[k]; if (!v) return; out.push([e.name, fill(e.line) + (v === 'limited' && e.limited ? ' ' + fill(e.limited) : '')]); });
    return out;
  }
  function show(id) {
    var nd = C.nodes[id], opts = optsFor(id), h;
    if (nd.type !== 'lab' && !nd.fixed) opts = A.shuffle(opts);
    S.cur = id; view = { id: id, opts: opts };
    h = '<div class="csd-card">' + art(nd.img || C.art) + chips() + '<div class="ga-meta">' + esc(nd.area) + '</div><h2 class="cf-t">' + esc(fill(nd.title)) + '</h2>';
    h += '<p class="cf-scene">' + esc(fill(nd.text)) + '</p>';
    if (nd.type === 'lab') {
      var L = labLines(), miss = kinds() - L.length;
      h += '<div class="cf-ev">' + L.map(function (l) { return '<div class="cf-e"><b>' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span></div>'; }).join('');
      if (miss) h += '<div class="cf-e csd-miss"><b>Not collected or not usable</b><span>' + miss + ' of ' + kinds() + ' kinds of evidence gave no usable results.</span></div>';
      h += '</div><div class="cf-ev">' + C.suspects.map(function (s) { return '<div class="cf-e csd-sus"><b>Suspect: ' + esc(s.n) + '</b><span>' + esc(s.d) + '</span></div>'; }).join('') + '</div>';
      if (nd.sgt) h += '<p class="cf-scene csd-note">' + esc(fill(nd.sgt)) + '</p>';
    }
    h += '<div class="ga-opts ga-1col">' + opts.map(function (o, i) { return '<button type="button" class="ga-btn cf-o" data-key="' + (i + 1) + '" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd>' + esc(o.t) + '</button>'; }).join('') + '</div></div>';
    stage(h);
    Array.prototype.forEach.call(g.stage.querySelectorAll('[data-i]'), function (b) { b.addEventListener('click', function () { choose(+b.getAttribute('data-i'), b); }); });
    toTop();
  }
  function apply(set) {
    if (!set) return;
    if (set.ev) for (var k in set.ev) S.ev[k] = set.ev[k];
    if (set.contam) S.contam += set.contam;
    if (set.chain) S.chain = true;
    if (set.flag) (Array.isArray(set.flag) ? set.flag : [set.flag]).forEach(function (f) { S.flags[f] = true; });
  }
  function choose(i, btn) {
    var nd = C.nodes[view.id], o = view.opts[i], best = null;
    view.opts.forEach(function (x) { if (x.g === 'best' && !best) best = x; });
    Array.prototype.forEach.call(g.stage.querySelectorAll('[data-i]'), function (b) { var j = +b.getAttribute('data-i'), x = view.opts[j]; b.disabled = true; if (x.g === 'best') b.classList.add('ga-ok'); else if (b === btn) b.classList.add('ga-bad'); else b.classList.add('ga-dim'); });
    apply(o.set); if (o.pick != null) S.pick = o.pick;
    S.n++; S.total += 100; S.good += o.pts;
    if (o.pts > 0) g.good(o.pts, btn); else g.bad(btn);
    if (o.g !== 'best') S.lessons.push({ w: fill(nd.title), t: o.fb });
    var label = o.g === 'best' ? 'Best practice.' : o.g === 'ok' ? 'Acceptable, but not the best.' : 'Not recommended.';
    var wd = d.createElement('div'); wd.className = 'cf-why'; wd.innerHTML = '<b>' + label + '</b> ' + esc(o.fb) + (o.g !== 'best' && best ? '<span class="csd-best"><b>Best choice:</b> ' + esc(best.t) + '</span>' : '');
    var card = g.stage.querySelector('.csd-card'); card.appendChild(wd);
    var done = nd.type === 'lab', nx = nextOf(nd);
    var n = d.createElement('button'); n.type = 'button'; n.className = 'ga-btn ga-big'; n.textContent = done ? 'See what happens' : 'Continue'; n.setAttribute('data-key', 'Enter');
    n.addEventListener('click', function () { if (done) finish(); else show(nx); });
    card.appendChild(n); try { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  function endingId() {
    var v = evCount(), hurt = S.chain || S.contam >= 2 || S.flags.illegal;
    if (S.pick === -1) return (!hurt && v >= 3) ? 'slow' : 'careful';
    if (S.pick !== S.culprit) return 'wrong';
    if (S.flags.illegal && C.endings.illegal) return 'illegal';
    if (S.chain) return 'chain';
    if (S.contam >= 2) return 'contam';
    if (v >= 4 && S.contam === 0) return 'exemplary';
    if (v >= 3) return 'solved';
    return 'weak';
  }
  function finish() {
    var id = endingId(), e = C.endings[id], bonus = BONUS[id] || 0, v = evCount();
    if (bonus) g.setScore(g.score + bonus);
    var lines = [esc(fill(e.d)), 'Procedure points: ' + (S.total ? Math.round(S.good / S.total * 100) : 0) + '% of the best possible. Usable evidence: ' + v + ' of ' + kinds() + ' kinds. Bonus for the ending: ' + bonus + '.'];
    var ex = d.createElement('div'); ex.className = 'csd-lessons';
    var seen = {}, L = S.lessons.filter(function (x) { if (seen[x.w]) return false; seen[x.w] = 1; return true; }).slice(0, 6);
    ex.innerHTML = '<h3>Lessons to remember</h3>' + (L.length ? '<ul>' + L.map(function (x) { return '<li><b>' + esc(x.w) + ':</b> ' + esc(x.t) + '</li>'; }).join('') + '</ul>' : '<p>No procedure mistakes this time. Try again with a different suspect and see if the results hold.</p>');
    if (e.tip) { var tip = d.createElement('p'); tip.className = 'csd-tip'; tip.textContent = e.tip; ex.appendChild(tip); }
    var again = d.createElement('p'); again.className = 'csd-note'; again.textContent = 'Case: ' + C.picker + '. Pick another storyline on the start screen after you press Play again.'; ex.appendChild(again);
    g.end(e.t, lines, ex);
  }
  /* ---------- picker on the briefing card ---------- */
  var orig = null;
  function decorate() {
    var go = d.getElementById('csd-go'); if (!go || go.__story) return; go.__story = true;
    var card = go.closest('.csd-card'); if (!card) return;
    if (!orig) { var m0 = card.querySelector('.ga-meta'), t0 = card.querySelector('.cf-t'), p0 = card.querySelector('.cf-scene'); orig = { meta: m0 && m0.textContent, title: t0 && t0.textContent, text: p0 && p0.textContent }; }
    var box = d.createElement('div'); box.className = 'csd-story';
    box.innerHTML = '<label style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-weight:700;margin:0 0 10px;color:#fff">Storyline <select id="csd-story" style="font:inherit;padding:6px 8px;border-radius:8px;border:2px solid #7EC8E3;background:#fff;color:#0A0C0F;max-width:100%"><option value="random">Random case</option><option value="larkspur">' + esc(BUILTIN.picker) + '</option>' +
      CASES.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.picker) + '</option>'; }).join('') + '</select></label>';
    go.parentNode.insertBefore(box, go);
    var sel = box.querySelector('select'); sel.value = choice();
    function brief() {
      var v = sel.value, c = byId(v), m = card.querySelector('.ga-meta'), t = card.querySelector('.cf-t'), p = card.querySelector('.cf-scene'), a = card.querySelector('.csd-art');
      if (c) { if (m) m.textContent = c.caseNo; if (t) t.textContent = c.title; if (p) p.textContent = c.intro; }
      else if (v === 'random') { if (m) m.textContent = 'Fictional case: chosen at random'; if (t) t.textContent = 'Crime Scene Detective'; if (p) p.textContent = 'You will get one of ' + (CASES.length + 1) + ' fictional cases at random: a house burglary, ' + CASES.map(function (x) { return x.short || x.picker; }).join(', ') + '. Each case has its own choices, its own random suspect and its own endings.'; }
      else if (orig) { if (m) m.textContent = orig.meta; if (t) t.textContent = orig.title; if (p) p.textContent = orig.text; }
      if (a && c && c.art && D.art) { var tmp = d.createElement('div'); tmp.innerHTML = art(c.art); if (tmp.firstChild) a.replaceWith(tmp.firstChild); }
    }
    sel.addEventListener('change', function () { lsSet(KEY, sel.value); brief(); });
    brief();
  }
  d.addEventListener('click', function (e) {
    var go = e.target && e.target.closest && e.target.closest('#csd-go'); if (!go) return;
    var sel = d.getElementById('csd-story'), v = sel ? sel.value : choice();
    if (v === 'random') { var all = ['larkspur'].concat(CASES.map(function (c) { return c.id; })); v = all[Math.floor(Math.random() * all.length)]; }
    var c = byId(v); if (!c) return; /* built-in burglary: let game.js handle it */
    e.preventDefault(); e.stopImmediatePropagation();
    g = D.game; if (!g) return;
    start(c);
  }, true);
  var root = d.getElementById('ga-root');
  if (root && w.MutationObserver) new MutationObserver(decorate).observe(root, { childList: true, subtree: true });
  decorate();
  D.story = { cases: CASES, peek: function () { return { id: view && view.id, grades: view && view.opts.map(function (o) { return o.g; }), state: S, story: C && C.id }; } };
})(window, document);
