/* Exam Review Demos: one data-driven engine for Review Board, Quiz Blitz and Match Up.
   Reads window.EXAM_DEMO. No accounts, no network calls, no tracking. Best scores stay on this device only. */
(function () {
  "use strict";
  var D = window.EXAM_DEMO, root = document.getElementById("ga-root");
  if (!D || !root) return;
  var LS = window.localStorage;
  function lsGet(k, d) { try { var v = LS.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var actx = null, muted = lsGet("xd-mute", "0") === "1";
  function tone(f, d, type, vol, when) { if (muted) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); var t = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain(); o.type = type || "square"; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {} }
  var SFX = { ok: function () { tone(620, 0.08); tone(930, 0.1, "square", 0.04, 0.07); }, bad: function () { tone(180, 0.2, "sawtooth", 0.05); }, win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.12, "square", 0.04, i * 0.09); }); } };
  /* questions: [q, options, answerIndex, fromSource(1|0)] */
  var cats = (D.categories || []).map(function (c) { return { name: c.name, qs: c.qs.map(function (x) { return { q: x[0], o: x[1], a: x[2], s: x[3] !== 0 }; }) }; });
  var allQ = []; cats.forEach(function (c) { c.qs.forEach(function (q) { q.cat = c.name; allQ.push(q); }); });
  var pairs = (D.pairs || []).map(function (p) { return { name: p.name, s: p.s !== 0, items: p.items }; });
  var key = "xd-" + D.id;

  root.innerHTML = "";
  var box = el("div", "xd"); root.appendChild(box);
  var bar = el("div", "xd-bar"); box.appendChild(bar);
  var modes = [["board", "Review Board"], ["blitz", "Quiz Blitz"]]; if (pairs.length) modes.push(["match", "Match Up"]);
  var tabs = el("div", "xd-tabs"); tabs.setAttribute("role", "tablist"); bar.appendChild(tabs);
  var tabBtns = {};
  modes.forEach(function (m) { var b = el("button", "xd-tab", m[1]); b.type = "button"; b.setAttribute("role", "tab"); b.addEventListener("click", function () { go(m[0]); }); tabs.appendChild(b); tabBtns[m[0]] = b; });
  bar.appendChild(el("span", "xd-sp"));
  var snd = el("button", "xd-ico", muted ? "Sound off" : "Sound on"); snd.type = "button";
  snd.addEventListener("click", function () { muted = !muted; lsSet("xd-mute", muted ? "1" : "0"); snd.textContent = muted ? "Sound off" : "Sound on"; });
  bar.appendChild(snd);
  var stage = el("div", "xd-stage"); box.appendChild(stage);
  var timers = [];
  function clearTimers() { timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = []; }
  function go(m) { clearTimers(); Object.keys(tabBtns).forEach(function (k) { tabBtns[k].setAttribute("aria-selected", k === m ? "true" : "false"); }); stage.innerHTML = ""; lsSet(key + "-mode", m); ({ board: board, blitz: blitz, match: match })[m](); }

  function sampleTag(q) { return null; }
  /* One question card. onDone(correct) */
  function askCard(host, q, meta, onDone, opts) {
    opts = opts || {};
    var card = el("div", "xd-card"); host.appendChild(card);
    if (meta) card.appendChild(el("div", "xd-meta", meta));
    var st = sampleTag(q); if (st) card.appendChild(st);
    card.appendChild(el("div", "xd-q", q.q));
    var order = opts.keepOrder ? q.o.map(function (_, i) { return i; }) : shuffle(q.o.map(function (_, i) { return i; }));
    if (q.o.length === 2 && /^(true|false)$/i.test(q.o[0])) order = [0, 1];
    var grid = el("div", "xd-opts" + (q.o.some(function (t) { return t.length > 46; }) ? " xd-1col" : "")); card.appendChild(grid);
    var done = false, btns = [];
    order.forEach(function (oi, k) {
      var b = el("button", "xd-opt"); b.type = "button";
      b.appendChild(el("kbd", null, String(k + 1))); b.appendChild(document.createTextNode(" " + q.o[oi]));
      b.addEventListener("click", function () { choose(oi, b); }); grid.appendChild(b); btns.push([oi, b]);
    });
    function choose(oi, b) {
      if (done) return; done = true; document.removeEventListener("keydown", onKey);
      var ok = oi === q.a;
      btns.forEach(function (p) { p[1].disabled = true; if (p[0] === q.a) p[1].classList.add("xd-ok"); else if (p[1] === b) p[1].classList.add("xd-bad"); else p[1].classList.add("xd-dim"); });
      if (ok) SFX.ok(); else SFX.bad();
      onDone(ok, card);
    }
    function onKey(e) { var n = parseInt(e.key, 10); if (n >= 1 && n <= btns.length && card.isConnected) { e.preventDefault(); btns[n - 1][1].click(); } }
    document.addEventListener("keydown", onKey);
    return card;
  }

  /* REVIEW BOARD: categories x point values, 1 to 4 teams take turns */
  var bstate = null;
  function board() {
    var rows = 0; cats.forEach(function (c) { rows = Math.max(rows, c.qs.length); }); rows = Math.min(rows, 5);
    if (!bstate) bstate = { teams: Number(lsGet(key + "-teams", "2")) || 2, scores: [0, 0, 0, 0], turn: 0, used: {} };
    var top = el("div", "xd-row"); stage.appendChild(top);
    var tl = el("label", "xd-lab", "Teams "); var sel = el("select", "xd-sel");
    [1, 2, 3, 4].forEach(function (n) { var o = el("option", null, String(n)); o.value = n; if (n === bstate.teams) o.selected = true; sel.appendChild(o); });
    sel.addEventListener("change", function () { bstate.teams = Number(sel.value); lsSet(key + "-teams", sel.value); bstate.turn = 0; render(); });
    tl.appendChild(sel); top.appendChild(tl);
    var sb = el("div", "xd-scores"); top.appendChild(sb);
    var rs = el("button", "xd-ico", "New board"); rs.type = "button"; rs.addEventListener("click", function () { bstate = { teams: bstate.teams, scores: [0, 0, 0, 0], turn: 0, used: {} }; render(); }); top.appendChild(rs);
    var grid = el("div", "xd-board"); grid.style.setProperty("--cols", cats.length); stage.appendChild(grid);
    var panel = el("div", "xd-panel"); stage.appendChild(panel);
    function render() {
      sb.innerHTML = "";
      for (var t = 0; t < bstate.teams; t++) { var s = el("div", "xd-team" + (t === bstate.turn ? " xd-turn" : "")); s.appendChild(el("small", null, bstate.teams === 1 ? "Score" : "Team " + (t + 1))); s.appendChild(el("b", null, String(bstate.scores[t]))); sb.appendChild(s); }
      grid.innerHTML = "";
      cats.forEach(function (c) { var h = el("div", "xd-cat", c.name); grid.appendChild(h); });
      for (var r = 0; r < rows; r++) cats.forEach(function (c, ci) {
        var q = c.qs[r], id = ci + "-" + r, pts = (r + 1) * 100;
        var b = el("button", "xd-tile", q ? String(pts) : ""); b.type = "button";
        if (!q || bstate.used[id]) { b.disabled = true; b.classList.add("xd-used"); if (q) b.textContent = ""; }
        else b.addEventListener("click", function () { open(q, id, pts, c.name); });
        b.setAttribute("aria-label", c.name + " for " + pts);
        grid.appendChild(b);
      });
      var left = 0; cats.forEach(function (c, ci) { for (var r = 0; r < Math.min(rows, c.qs.length); r++) if (!bstate.used[ci + "-" + r]) left++; });
      if (!left) finish();
    }
    function open(q, id, pts, cname) {
      grid.hidden = true; panel.innerHTML = "";
      var who = bstate.teams === 1 ? "" : "Team " + (bstate.turn + 1) + " | ";
      askCard(panel, q, who + cname + " for " + pts, function (ok, card) {
        bstate.used[id] = true; if (ok) bstate.scores[bstate.turn] += pts;
        card.appendChild(el("div", ok ? "xd-res xd-good" : "xd-res xd-miss", ok ? "Correct! +" + pts : "Not quite. The answer is highlighted in green."));
        var nx = el("button", "xd-big", "Back to the board"); nx.type = "button";
        nx.addEventListener("click", function () { bstate.turn = (bstate.turn + 1) % bstate.teams; panel.innerHTML = ""; grid.hidden = false; render(); });
        card.appendChild(nx); nx.focus();
      });
    }
    function finish() {
      var best = 0, win = []; for (var t = 0; t < bstate.teams; t++) { if (bstate.scores[t] > best) { best = bstate.scores[t]; win = [t]; } else if (bstate.scores[t] === best) win.push(t); }
      var f = el("div", "xd-end"); f.appendChild(el("h2", null, "Board cleared!"));
      f.appendChild(el("p", null, bstate.teams === 1 ? "Final score: " + best : (win.length > 1 ? "Tie between Team " + win.map(function (w) { return w + 1; }).join(" and Team ") : "Team " + (win[0] + 1) + " wins") + " with " + best + " points."));
      panel.innerHTML = ""; panel.appendChild(f); SFX.win();
    }
    render();
  }

  /* QUIZ BLITZ: 90 second rapid fire, streak bonus */
  function blitz() {
    var intro = el("div", "xd-card xd-center"); stage.appendChild(intro);
    intro.appendChild(el("h2", null, "Quiz Blitz"));
    intro.appendChild(el("p", null, "Answer as many as you can in 90 seconds. 100 points each, plus a streak bonus. Keys 1 to 4 work too."));
    var bk = key + "-blitz-best"; intro.appendChild(el("p", "xd-meta", "Best on this device: " + (Number(lsGet(bk, "0")) || 0)));
    var st = el("button", "xd-big", "Start"); st.type = "button"; intro.appendChild(st); st.focus();
    st.addEventListener("click", function () {
      stage.innerHTML = ""; var score = 0, streak = 0, right = 0, seen = 0, left = 90, deck = shuffle(allQ), i = 0, over = false;
      var hud = el("div", "xd-row"); stage.appendChild(hud);
      function stat(lbl) { var s = el("div", "xd-team"); s.appendChild(el("small", null, lbl)); var b = el("b", null, "0"); s.appendChild(b); hud.appendChild(s); return b; }
      var sS = stat("Score"), sK = stat("Streak"), sT = stat("Time");
      var tb = el("div", "xd-timer"); var ti = el("i"); tb.appendChild(ti); stage.appendChild(tb);
      var host = el("div"); stage.appendChild(host);
      function tick() { sT.textContent = left + "s"; ti.style.width = (left / 90 * 100) + "%"; tb.classList.toggle("xd-low", left <= 10); }
      tick();
      timers.push(setInterval(function () { left--; tick(); if (left <= 0) end(); }, 1000));
      function next() {
        if (over) return; host.innerHTML = ""; if (i >= deck.length) { deck = shuffle(allQ); i = 0; }
        var q = deck[i++]; seen++;
        askCard(host, q, q.cat, function (ok) {
          if (ok) { streak++; right++; score += 100 + Math.min(streak - 1, 10) * 20; } else streak = 0;
          sS.textContent = score; sK.textContent = streak;
          timers.push(setTimeout(next, ok ? 550 : 1500));
        });
      }
      function end() {
        if (over) return; over = true; clearTimers(); host.innerHTML = "";
        var best = Number(lsGet(bk, "0")) || 0, nb = score > best; if (nb) lsSet(bk, String(score));
        var f = el("div", "xd-card xd-center xd-end"); f.appendChild(el("h2", null, "Time!"));
        f.appendChild(el("div", "xd-final", String(score)));
        f.appendChild(el("p", null, right + " correct out of " + seen + " answered."));
        if (nb) f.appendChild(el("p", "xd-newbest", "New best on this device!"));
        var again = el("button", "xd-big", "Play again"); again.type = "button"; again.addEventListener("click", function () { go("blitz"); }); f.appendChild(again);
        host.appendChild(f); SFX.win(); again.focus();
      }
      next();
    });
  }

  /* MATCH UP: tap a term, then its match. 4 pairs per round */
  function match() {
    var setSel = el("div", "xd-row"); stage.appendChild(setSel);
    var pi = Number(lsGet(key + "-pairset", "0")) || 0; if (pi >= pairs.length) pi = 0;
    if (pairs.length > 1) { var lab = el("label", "xd-lab", "Set "); var sel = el("select", "xd-sel"); pairs.forEach(function (p, k) { var o = el("option", null, p.name); o.value = k; if (k === pi) o.selected = true; sel.appendChild(o); }); sel.addEventListener("change", function () { lsSet(key + "-pairset", sel.value); go("match"); }); lab.appendChild(sel); setSel.appendChild(lab); }
    var P = pairs[pi]; var hud = el("div", "xd-scores"); setSel.appendChild(hud);
    var tS = el("div", "xd-team"); tS.appendChild(el("small", null, "Time")); var tb = el("b", null, "0s"); tS.appendChild(tb); hud.appendChild(tS);
    var mS = el("div", "xd-team"); mS.appendChild(el("small", null, "Misses")); var mb = el("b", null, "0"); mS.appendChild(mb); hud.appendChild(mS);
    
    stage.appendChild(el("p", "xd-help", P.name + ": tap an item on the left, then its match on the right."));
    var items = shuffle(P.items), rounds = [], k; for (k = 0; k < items.length; k += 4) rounds.push(items.slice(k, k + 4));
    if (rounds.length > 1 && rounds[rounds.length - 1].length < 2) { rounds[rounds.length - 2] = rounds[rounds.length - 2].concat(rounds.pop()); }
    var ri = 0, misses = 0, t0 = Date.now(), wrap = el("div", "xd-match"); stage.appendChild(wrap);
    timers.push(setInterval(function () { tb.textContent = Math.round((Date.now() - t0) / 1000) + "s"; }, 500));
    function round() {
      wrap.innerHTML = ""; var R = rounds[ri], L = el("div", "xd-col"), Rt = el("div", "xd-col"); wrap.appendChild(L); wrap.appendChild(Rt);
      var pick = null, got = 0;
      R.forEach(function (p, idx) { var b = el("button", "xd-opt", p[0]); b.type = "button"; b.dataset.i = idx; b.addEventListener("click", function () { if (b.disabled) return; if (pick) pick.classList.remove("xd-sel1"); pick = b; b.classList.add("xd-sel1"); }); L.appendChild(b); });
      shuffle(R.map(function (_, i) { return i; })).forEach(function (idx) { var b = el("button", "xd-opt xd-def", R[idx][1]); b.type = "button"; b.addEventListener("click", function () {
        if (!pick || b.disabled) return;
        if (Number(pick.dataset.i) === idx) { SFX.ok(); pick.disabled = true; b.disabled = true; pick.classList.remove("xd-sel1"); pick.classList.add("xd-ok"); b.classList.add("xd-ok"); pick = null; got++; if (got === R.length) { ri++; timers.push(setTimeout(ri < rounds.length ? round : done, 500)); } }
        else { SFX.bad(); misses++; mb.textContent = misses; b.classList.add("xd-bad"); setTimeout(function () { b.classList.remove("xd-bad"); }, 450); }
      }); Rt.appendChild(b); });
    }
    function done() {
      clearTimers(); var secs = Math.round((Date.now() - t0) / 1000), bk = key + "-match-" + pi, best = Number(lsGet(bk, "0")) || 0, nb = !best || secs < best; if (nb) lsSet(bk, String(secs));
      wrap.innerHTML = ""; var f = el("div", "xd-card xd-center xd-end"); f.appendChild(el("h2", null, "All matched!"));
      f.appendChild(el("div", "xd-final", secs + "s")); f.appendChild(el("p", null, misses + " misses. Best time on this device: " + (nb ? secs : best) + "s"));
      var again = el("button", "xd-big", "Play again"); again.type = "button"; again.addEventListener("click", function () { go("match"); }); f.appendChild(again);
      wrap.appendChild(f); SFX.win();
    }
    round();
  }
  var start = lsGet(key + "-mode", "board"); if (!tabBtns[start]) start = "board";
  go(start);
})();
