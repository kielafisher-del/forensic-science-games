/* The Forensic Arcade: shared helpers (HUD, sound, score pops, personal bests, play again).
   Scores are saved on this device only. */
(function () {
  "use strict";
function gate(id){return true;}
function noop(t,d){}
  var LS = window.localStorage;
  function lsGet(k, d) { try { var v = LS.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s >>> 0) / 4294967296; }; }
  var R = Math.random;
  function pick(a, r) { return a[Math.floor((r || R)() * a.length)]; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((r || R)() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }
  var actx = null, muted = lsGet("fsg-arcade-mute", "0") === "1";
  function tone(freq, dur, type, vol, when) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t = actx.currentTime + (when || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  var SFX = {
    ok: function (combo) { var b = 520 + Math.min(combo || 0, 12) * 40; tone(b, 0.08); tone(b * 1.5, 0.1, "square", 0.05, 0.07); },
    bad: function () { tone(180, 0.18, "sawtooth", 0.06); tone(120, 0.25, "sawtooth", 0.05, 0.12); },
    tap: function () { tone(880, 0.03, "square", 0.03); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.12, "square", 0.05, i * 0.09); }); },
    tick: function () { tone(1200, 0.02, "square", 0.02); }
  };
  function pacificDate(d) {
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d || new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return o.year + "-" + o.month + "-" + o.day;
  }
  function submit(gameId, score, meta) {}
  /* Game shell. opts: {id, root, diffs:true|false, timer:false|seconds, statLabels, onStart(api), bestKey} */
  function Game(opts) {
    var self = this, root = typeof opts.root === "string" ? document.querySelector(opts.root) : opts.root;
    this.id = opts.id; this.opts = opts; this.root = root;
    this.diff = lsGet("fsg-arcade-diff-" + opts.id, "easy");
    root.classList.add("ga"); root.innerHTML = "";
    var hud = el("div", "ga-hud"); root.appendChild(hud);
    this.sScore = el("div", "ga-stat", "<small>Score</small><b>0</b>");
    this.sStreak = el("div", "ga-stat", "<small>" + (opts.streakLabel || "Streak") + "</small><b>0</b>");
    this.sBest = el("div", "ga-stat", "<small>Best</small><b>0</b>");
    hud.appendChild(this.sScore); if (opts.streak !== false) hud.appendChild(this.sStreak); hud.appendChild(this.sBest);
    if (opts.lives) { this.sLives = el("div", "ga-stat", "<small>Lives</small><b>3</b>"); hud.appendChild(this.sLives); }
    hud.appendChild(el("span", "ga-sp"));
    if (opts.diffs !== false) {
      var dg = el("div", "ga-diff"); dg.setAttribute("role", "group"); dg.setAttribute("aria-label", "Difficulty");
      [["easy", "Easy"], ["medium", "Med"], ["hard", "Hard"]].forEach(function (d) {
        var b = el("button", null, d[1]); b.type = "button"; b.setAttribute("data-d", d[0]); b.setAttribute("aria-pressed", d[0] === self.diff ? "true" : "false");
        b.setAttribute("aria-label", d[0] + " difficulty");
        b.addEventListener("click", function () { self.setDiff(d[0]); }); dg.appendChild(b);
      }); hud.appendChild(dg); this.diffGroup = dg;
    }
    if (opts.sound !== false) {
      var mb = el("button", "ga-ico", muted ? "Sound off" : "Sound on"); mb.type = "button"; mb.setAttribute("aria-pressed", muted ? "true" : "false");
      mb.addEventListener("click", function () { muted = !muted; lsSet("fsg-arcade-mute", muted ? "1" : "0"); mb.textContent = muted ? "Sound off" : "Sound on"; mb.setAttribute("aria-pressed", muted ? "true" : "false"); });
      hud.appendChild(mb);
    }
    if (opts.timer) { this.timerBar = el("div", "ga-timer", "<i></i>"); root.appendChild(this.timerBar); }
    this.stage = el("div", "ga-stage"); root.appendChild(this.stage);
    this.over = el("div", "ga-over"); this.over.hidden = true; this.over.setAttribute("role", "dialog"); this.over.setAttribute("aria-live", "polite"); root.appendChild(this.over);
    this.live = el("div", null); this.live.setAttribute("aria-live", "polite"); this.live.style.cssText = "position:absolute;left:-9999px"; root.appendChild(this.live);
    this.refreshBest();
  }
  Game.prototype.bestKey = function () { return "fsg-arcade-best-" + this.id + (this.opts.diffs === false ? "" : "-" + this.diff); };
  Game.prototype.best = function () { return Number(lsGet(this.bestKey(), "0")) || 0; };
  Game.prototype.refreshBest = function () { this.sBest.querySelector("b").textContent = fmt(this.best()); };
  Game.prototype.setDiff = function (d) {
    this.diff = d; lsSet("fsg-arcade-diff-" + this.id, d);
    if (this.diffGroup) Array.prototype.forEach.call(this.diffGroup.children, function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-d") === d ? "true" : "false"); });
    this.refreshBest(); this.start();
  };
  Game.prototype.start = function () {
    if (!gate(this.id)) return;
    if (window.FSGScores && FSGScores.enabled) FSGScores.start(this.lbId());
    var self = this; this.lives = this.opts.lives ? ({ easy: 3, medium: 2, hard: 1 }[this.diff] || 2) : 0; if (this.sLives) this.sLives.querySelector("b").textContent = this.lives; this.stopTimer(); this.over.hidden = true; this.score = 0; this.streak = 0; this.maxStreak = 0; this.t0 = Date.now(); this.ended = false;
    this.setScore(0); this.setStreak(0);
    if (this.opts.timer) {
      this.left = this.opts.timer; this.drawTimer();
      this.timer = setInterval(function () { self.left -= 0.25; self.drawTimer(); if (self.left <= 5 && Math.abs(self.left - Math.round(self.left)) < 0.01 && self.left > 0) SFX.tick(); if (self.left <= 0) self.end(self.opts.timeUpText || "Time"); }, 250);
    }
    this.opts.onStart.call(this, this);
  };
  Game.prototype.drawTimer = function () { if (!this.timerBar) return; var p = Math.max(0, this.left / this.opts.timer) * 100; this.timerBar.firstChild.style.width = p + "%"; this.timerBar.classList.toggle("ga-low", this.left <= 10); };
  Game.prototype.addTime = function (s) { if (this.opts.timer) { this.left = Math.max(0, Math.min(this.opts.timer, this.left + s)); this.drawTimer(); } };
  Game.prototype.stopTimer = function () { if (this.timer) clearInterval(this.timer); this.timer = null; };
  Game.prototype.setScore = function (n) { this.score = n; this.sScore.querySelector("b").textContent = fmt(n); };
  Game.prototype.setStreak = function (n) { this.streak = n; if (n > this.maxStreak) this.maxStreak = n; this.sStreak.querySelector("b").textContent = n; this.sStreak.classList.toggle("ga-hot", n >= 3); };
  Game.prototype.flash = function (good) {
    var r = this.root, c = good ? "ga-flash-ok" : "ga-flash-bad"; r.classList.remove("ga-flash-ok", "ga-flash-bad"); void r.offsetWidth; r.classList.add(c);
    setTimeout(function () { r.classList.remove(c); }, 450);
  };
  Game.prototype.pop = function (text, anchor, neg) {
    var p = el("div", "ga-pop" + (neg ? " ga-neg" : ""), esc(text)), rr = this.root.getBoundingClientRect(), x = rr.width / 2 - 30, y = rr.height / 2 - 20;
    if (anchor && anchor.getBoundingClientRect) { var a = anchor.getBoundingClientRect(); x = a.left - rr.left + a.width / 2 - 24; y = a.top - rr.top - 6; }
    p.style.left = Math.max(4, x) + "px"; p.style.top = Math.max(4, y) + "px"; this.root.appendChild(p); setTimeout(function () { p.remove(); }, 850);
  };
  Game.prototype.good = function (pts, anchor) { this.setStreak(this.streak + 1); this.setScore(this.score + pts); SFX.ok(this.streak); this.flash(true); this.pop("+" + pts, anchor); this.say("Correct. Plus " + pts); };
  Game.prototype.bad = function (anchor, text) { this.setStreak(0); SFX.bad(); this.flash(false); if (text) this.pop(text, anchor, true); this.say("Miss"); };
  Game.prototype.say = function (t) { this.live.textContent = t; };
  /* returns true when a spare life was used and play continues */
  Game.prototype.loseLife = function () { if (!this.opts.lives || this.ended) return false; this.lives--; if (this.sLives) this.sLives.querySelector("b").textContent = Math.max(0, this.lives); if (this.lives > 0) { this.pop(this.lives + (this.lives > 1 ? " lives left" : " life left"), this.stage, true); this.say("Miss. " + this.lives + " left"); return true; } return false; };
  Game.prototype.lbId = function () { return (this.opts.scoreId || this.id) + (this.opts.diffs === false ? '' : '-' + this.diff); };
  Game.prototype.end = function (title, lines, extra) {
    if (this.ended) return; this.ended = true; this.stopTimer();
    var self = this, prev = this.best(), nb = this.score > prev;
    if (nb) lsSet(this.bestKey(), String(this.score)); this.refreshBest();
    var meta = { difficulty: this.opts.diffs === false ? undefined : this.diff, durationMs: Date.now() - this.t0 };
    if (this.opts.meta) { var m = this.opts.meta.call(this); for (var k in m) meta[k] = m[k]; }
    if (this.score > 0 && this.opts.submit !== false) submit(this.opts.scoreId || this.id, this.score, meta);
    if (nb && this.score > 0) SFX.win();
    var h = "<h2>" + esc(title || "Game over") + "</h2><div class=\"ga-final\">" + fmt(this.score) + "</div>";
    if (nb && this.score > 0) h += "<p class=\"ga-newbest\">New personal best</p>"; else h += "<p>Best: " + fmt(Math.max(prev, this.score)) + "</p>";
    (lines || []).forEach(function (l) { h += "<p>" + l + "</p>"; });
    this.over.innerHTML = h;
    if (extra) this.over.appendChild(extra);
    if (this.score > 0 && window.FSGScores && FSGScores.enabled) this.over.appendChild(FSGScores.savePanel(this.lbId(), this.score));
    var b = el("button", "ga-btn ga-big", "Play again"); b.type = "button"; b.addEventListener("click", function () { self.start(); });
    this.over.appendChild(b); this.over.hidden = false; setTimeout(function () { b.focus(); }, 30);
  };
  /* Keyboard: Enter or Space on the over screen replays; number keys pick options via data-key */
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
    var ov = document.querySelector(".ga-over:not([hidden])");
    if (ov && (e.key === "Enter" || e.key === " ")) { var pb = ov.querySelector(".ga-big"); if (pb && document.activeElement !== pb) { e.preventDefault(); pb.click(); } return; }
    if (ov) return;
    var k = e.key; var btn = document.querySelector('.ga [data-key="' + (k.length === 1 ? k.toLowerCase() : k) + '"]:not([disabled])');
    if (btn) { e.preventDefault(); btn.click(); }
  });
  /* Swipe helper: calls cb("up"|"down"|"left"|"right") */
  function swipe(node, cb) {
    var sx, sy, st;
    node.addEventListener("touchstart", function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    node.addEventListener("touchend", function (e) { var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Date.now() - st > 700) return; if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return; cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")); }, { passive: true });
  }
  window.FSGA = { Game: Game, el: el, esc: esc, rng: rng, pick: pick, shuffle: shuffle, fmt: fmt, sfx: SFX, pacificDate: pacificDate, submit: submit, swipe: swipe, lsGet: lsGet, lsSet: lsSet, isMuted: function () { return muted; } };
})();
