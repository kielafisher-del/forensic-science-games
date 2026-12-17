/* TFR N64 3D games: arcade layer shared by all eleven games.
   Synthesized WebAudio sound (no audio files), global mute, local top-10 high scores with 3-letter initials,
   answer streak bonus, missed-question review, stage select unlocked by score, difficulty and reduced motion settings,
   pause menu (Esc or P), loading screen and a landscape prompt on phones. Everything is stored in localStorage only. */
(function () {
"use strict";
var R = window.TFRArcade = {};
var KEY = document.body.getAttribute("data-game") || "game";
R.key = KEY;
R.gid = "retro-" + ({ volley: "volley", links: "links", rally: "road-rally", lanes: "lanes" }[KEY] || KEY) + "-3d";
var SKEY = "tfr-n64-settings", HKEY = "tfr-n64-hs-" + KEY, UKEY = "tfr-n64-stage-" + KEY;
function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

/* ---------- settings ---------- */
var defaults = { diff: "normal", reduced: false, muted: false, music: true };
R.settings = Object.assign({}, defaults, lsGet(SKEY, {}));
try { if (!lsGet(SKEY, null) && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) R.settings.reduced = true; } catch (e) {}
R.save = function () { lsSet(SKEY, R.settings); };
R.DIFF = { easy: 0.8, normal: 1, hard: 1.25 };
R.mult = function () { return R.DIFF[R.settings.diff] || 1; };
R.diff = function () { return R.settings.diff; };

/* ---------- stages ---------- */
var CFG = {
  rally: { names: ["Desert Highway", "Canyon Switchbacks", "Night Pursuit"], unlock: [2200, 2800] },
  volley: { names: ["Rookie League", "Crime Lab League", "Championship"], unlock: [950, 1300] },
  links: { names: ["Front Sectors", "Back Sectors", "Storm Sectors"], unlock: [1000, 1300] },
  lanes: { names: ["Practice Lane", "League Night", "Pro Lane"], unlock: [800, 1100] },
  moto: { names: ["Dirt Track", "Mud Run", "Supercross"], unlock: [3000, 3600] },
  range: { names: ["Qualifier", "Marksman", "Expert"], unlock: [1500, 2500] },
  penalty: { names: ["Group Stage", "Knockout Round", "Cup Final"], unlock: [1400, 1800] },
  hoops: { names: ["Free Throw Line", "Around the Arc", "Moving Hoop"], unlock: [1600, 2100] },
  slope: { names: ["Blue Run", "Black Run", "Night Run"], unlock: [2800, 3400] },
  pinball: { names: ["Training Table", "Night Shift Table", "Cold Case Table"], unlock: [15000, 30000] },
  wrestling: { names: ["Dual Meet", "Regionals", "State"], unlock: [2400, 2900] }
};
var cfg = CFG[KEY] || { names: ["Stage 1", "Stage 2", "Stage 3"], unlock: [1000, 2000] };
R.stageNames = cfg.names;
R.unlockAt = cfg.unlock;
R.unlocked = function () {
    var u = lsGet(UKEY, 1);
  return Math.max(1, Math.min(3, u | 0));
};
R.stage = Math.min(R.unlocked(), lsGet(UKEY + "-sel", 1) | 0 || 1);
var qs = /[?&]stage=([123])/.exec(location.search); if (qs) R.stage = +qs[1];
R.stageName = function () { return cfg.names[R.stage - 1]; };

/* ---------- audio ---------- */
var AC = null, master = null, sfxBus = null, musBus = null;
function ctx() {
  if (AC) return AC;
  var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try { AC = new C(); } catch (e) { return null; }
  master = AC.createGain(); master.gain.value = R.settings.muted ? 0 : 0.8; master.connect(AC.destination);
  sfxBus = AC.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
  musBus = AC.createGain(); musBus.gain.value = R.settings.music ? 0.16 : 0; musBus.connect(master);
  return AC;
}
function unlockAudio() { var c = ctx(); if (c && c.state === "suspended") c.resume(); }
["pointerdown", "keydown", "touchstart"].forEach(function (ev) { window.addEventListener(ev, unlockAudio, { capture: true, passive: true }); });
function tone(f, t0, dur, type, vol, f2, bus) {
  var c = AC; if (!c) return;
  var o = c.createOscillator(), g = c.createGain();
  o.type = type || "square"; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus || sfxBus); o.start(t0); o.stop(t0 + dur + 0.02);
}
var noiseBuf = null;
function noise(t0, dur, vol, hp, bus) {
  var c = AC; if (!c) return;
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  s.buffer = noiseBuf; f.type = "highpass"; f.frequency.value = hp || 400;
  g.gain.setValueAtTime(vol || 0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t0); s.stop(t0 + dur + 0.02);
}
var SFX = {
  click: function (t) { tone(880, t, 0.05, "square", 0.15); },
  correct: function (t) { tone(660, t, 0.09, "square", 0.22); tone(990, t + 0.09, 0.16, "square", 0.22); },
  wrong: function (t) { tone(220, t, 0.18, "sawtooth", 0.2, 140); tone(150, t + 0.16, 0.22, "sawtooth", 0.18, 90); },
  hit: function (t) { noise(t, 0.08, 0.35, 1200); tone(300, t, 0.07, "square", 0.18, 120); },
  score: function (t) { tone(523, t, 0.07, "triangle", 0.25); tone(784, t + 0.07, 0.07, "triangle", 0.25); tone(1046, t + 0.14, 0.12, "triangle", 0.25); },
  jump: function (t) { tone(240, t, 0.18, "square", 0.18, 620); },
  crash: function (t) { noise(t, 0.45, 0.5, 120); tone(120, t, 0.35, "sawtooth", 0.25, 40); },
  shoot: function (t) { noise(t, 0.12, 0.55, 600); tone(180, t, 0.08, "square", 0.25, 60); },
  ding: function (t) { tone(1320, t, 0.25, "sine", 0.3); tone(1980, t, 0.18, "sine", 0.12); },
  shatter: function (t) { noise(t, 0.3, 0.4, 2500); tone(2400, t, 0.12, "triangle", 0.12, 900); },
  whoosh: function (t) { noise(t, 0.35, 0.25, 300); },
  pins: function (t) { for (var i = 0; i < 5; i++) { noise(t + i * 0.04, 0.09, 0.3, 900 + i * 200); tone(500 + i * 90, t + i * 0.04, 0.05, "square", 0.08); } },
  checkpoint: function (t) { tone(784, t, 0.08, "square", 0.2); tone(1046, t + 0.08, 0.08, "square", 0.2); tone(1318, t + 0.16, 0.16, "square", 0.2); },
  streak: function (t) { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.05, 0.08, "triangle", 0.2); }); },
  win: function (t) { [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) { tone(f, t + i * 0.11, 0.14, "square", 0.22); }); },
  lose: function (t) { [392, 330, 262, 196].forEach(function (f, i) { tone(f, t + i * 0.16, 0.2, "triangle", 0.25); }); },
  bounce: function (t) { tone(400, t, 0.06, "sine", 0.25, 200); },
  pause: function (t) { tone(660, t, 0.06, "square", 0.15); tone(440, t + 0.07, 0.08, "square", 0.15); }
};
R.sfx = function (name) {
  if (R.settings.muted) return;
  var c = ctx(); if (!c || c.state !== "running" || !SFX[name]) return;
  var now = c.currentTime;
  if (R._last && R._last[name] && now - R._last[name] < 0.04) return;
  (R._last = R._last || {})[name] = now;
  try { SFX[name](now + 0.005); } catch (e) {}
};

/* music: short original chiptune loops per game, 16 steps; numbers are semitones above A2 (-1 = rest) */
var SONGS = {
  rally: { bpm: 150, lead: [12, -1, 15, 17, 19, -1, 17, 15, 12, -1, 10, 12, 15, -1, 12, -1], bass: [0, 0, 7, 7, 5, 5, 3, 3] },
  volley: { bpm: 128, lead: [7, 11, 14, -1, 12, 11, 7, -1, 9, 12, 16, -1, 14, 12, 9, -1], bass: [0, 7, 5, 7, 2, 9, 7, 5] },
  links: { bpm: 96, lead: [16, -1, 19, -1, 21, 19, 16, -1, 14, -1, 16, -1, 12, -1, -1, -1], bass: [0, 7, 9, 5, 0, 7, 5, 7] },
  lanes: { bpm: 112, lead: [12, 12, -1, 15, -1, 17, 15, 12, 10, -1, 12, -1, 7, -1, 10, -1], bass: [0, 0, 3, 3, 5, 5, 7, 3] },
  moto: { bpm: 160, lead: [12, 15, 19, 15, 12, 15, 20, 19, 17, 15, 12, 10, 12, -1, 15, -1], bass: [0, 0, 8, 8, 10, 10, 7, 7] },
  range: { bpm: 104, lead: [9, -1, 12, -1, 16, 14, 12, -1, 9, -1, 7, -1, 9, -1, -1, -1], bass: [0, 0, 5, 5, 3, 3, 7, 7] },
  penalty: { bpm: 132, lead: [12, -1, 16, 19, -1, 16, 12, -1, 14, -1, 17, 21, -1, 17, 14, -1], bass: [0, 0, 7, 7, 5, 5, 7, 7] },
  hoops: { bpm: 100, lead: [7, -1, 10, 12, -1, 10, 7, 5, 7, -1, 10, -1, 12, 14, 12, -1], bass: [0, 0, 0, 3, 5, 5, 5, 3] },
  slope: { bpm: 144, lead: [19, 17, 15, 12, -1, 15, 17, -1, 19, 22, 19, 17, 15, -1, 12, -1], bass: [0, 0, 5, 5, 8, 8, 7, 7] },
  pinball: { bpm: 138, lead: [12, 16, 19, 24, -1, 19, 16, -1, 14, 17, 21, 26, -1, 21, 17, -1], bass: [0, 0, 5, 5, 7, 7, 5, 5] },
  wrestling: { bpm: 138, lead: [7, 7, -1, 10, 12, -1, 10, 7, 5, 5, -1, 7, 8, -1, 7, -1], bass: [0, 0, 0, 5, 3, 3, 5, 7] }
};
var song = SONGS[KEY] || SONGS.rally, mTimer = null, mStep = 0, mNext = 0;
function nf(n) { return 110 * Math.pow(2, n / 12); }
function musicTick() {
  var c = AC; if (!c || c.state !== "running") return;
  var spb = 60 / song.bpm / 2;
  if (mNext < c.currentTime) mNext = c.currentTime + 0.05;
  while (mNext < c.currentTime + 0.2) {
    var s = mStep % 16, l = song.lead[s];
    if (l >= 0) tone(nf(l), mNext, spb * 0.9, "square", 0.18, 0, musBus);
    if (s % 2 === 0) tone(nf(song.bass[(s / 2) % 8] - 12), mNext, spb * 1.8, "triangle", 0.35, 0, musBus);
    if (s % 4 === 2) noise(mNext, 0.04, 0.12, 6000, musBus);
    mStep++; mNext += spb;
  }
}
R.musicOn = function () { if (mTimer) return; ctx(); mStep = 0; mNext = 0; mTimer = setInterval(musicTick, 60); };
R.musicOff = function () { clearInterval(mTimer); mTimer = null; };
R.setMuted = function (m) {
  R.settings.muted = !!m; R.save(); ctx();
  if (master) master.gain.value = m ? 0 : 0.8;
  var b = document.getElementById("arc-mute"); if (b) { b.textContent = m ? "Sound off" : "Sound on"; b.setAttribute("aria-pressed", m ? "true" : "false"); }
};
R.setMusic = function (on) { R.settings.music = !!on; R.save(); ctx(); if (musBus) musBus.gain.value = on ? 0.16 : 0; };

/* ---------- streak, review, bonus ---------- */
R.run = { streak: 0, best: 0, bonus: 0, missed: [], asked: 0, right: 0 };
R.resetRun = function () { R.run = { streak: 0, best: 0, bonus: 0, missed: [], asked: 0, right: 0 }; R._final = null; };
R.streakBonus = function () { return R.run.bonus; };
function wrapAsk() {
  var A = window.TFRAcademic; if (!A || !A.ask || A._arcWrapped) return;
  var orig = A.ask; A._arcWrapped = true;
  A.ask = function (stage, opts) {
    var sh = window.TFRShell; if (sh) sh.clearPressed && sh.clearPressed();
    return orig.call(A, stage, opts).then(function (r) {
      if (r && !r.none) {
        R.run.asked++;
        if (r.correct) {
          R.run.right++; R.run.streak++; R.run.best = Math.max(R.run.best, R.run.streak);
          var b = R.run.streak >= 2 ? 25 * Math.min(R.run.streak - 1, 8) : 0;
          R.run.bonus += b; R.sfx("correct");
          if (b) { setTimeout(function () { R.sfx("streak"); var s = window.TFRShell; if (s) s.banner("Streak x" + R.run.streak + ": +" + b + " bonus", 1100, "#7EC8E3"); }, 1150); }
        } else {
          R.run.streak = 0; R.sfx("wrong");
          if (r.q) R.run.missed.push({ q: r.q.q, a: r.q.choices[r.q.answer], explain: r.q.explain || "", standard: r.q.standard || "", timeout: !!r.timeout });
        }
      }
      return r;
    });
  };
}
/* called by engine saveBest: adds the streak bonus and difficulty multiplier once per run */
R.finalScore = function (key, v) {
  if (R._final != null) return R._final;
  R._raw = v;
  R._final = Math.round((v + R.run.bonus) * R.mult());
  return R._final;
};

/* ---------- high scores ---------- */
R.board = function () { var b = lsGet(HKEY, []); return Array.isArray(b) ? b : []; };
R.qualifies = function (s) { var b = R.board(); return s > 0 && (b.length < 10 || s > b[b.length - 1].s); };
R.addScore = function (ini, s) {
  ini = String(ini || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
  if (ini.length !== 3) return false;
  var b = R.board(); b.push({ i: ini, s: s, st: R.stage, d: R.settings.diff, t: Date.now() });
  b.sort(function (x, y) { return y.s - x.s || x.t - y.t; }); b = b.slice(0, 10); lsSet(HKEY, b); return true;
};
R.clearBoard = function () { try { localStorage.removeItem(HKEY); } catch (e) {} };
function boardHtml(hi) {
  var b = R.board();
  if (!b.length) return '<p class="arc-empty">No scores yet. Finish a run to post the first one.</p>';
  return '<table class="arc-board"><tr><th>#</th><th>Initials</th><th>Score</th><th>Stage</th><th>Level</th></tr>' + b.map(function (e, i) {
    return '<tr' + (e.t === hi ? ' class="me"' : "") + '><td>' + (i + 1) + "</td><td>" + esc(e.i) + "</td><td>" + e.s + "</td><td>" + (e.st || 1) + "</td><td>" + esc(e.d || "normal") + "</td></tr>";
  }).join("") + "</table>";
}

/* ---------- end screen extras ---------- */
function onEnd() {
  var card = document.getElementById("end-card"); if (!card || card.querySelector(".arc-end")) return;
  R.musicOff();
  var raw = R._raw != null ? R._raw : null, fin = R._final != null ? R._final : null;
  var box = document.createElement("div"); box.className = "arc-end";
  var h = '<div class="arc-sum">';
  if (fin != null) h += "<p>Game score <b>" + raw + "</b> + streak bonus <b>" + R.run.bonus + "</b> (best streak " + R.run.best + ")" + (R.mult() !== 1 ? " x " + R.mult() + " " + esc(R.settings.diff) : "") + " = <b class=\"arc-final\">" + fin + "</b></p>";
  var u = R.unlocked();
  if (fin != null && R.stage < 3 && fin >= cfg.unlock[R.stage - 1] && u <= R.stage) { lsSet(UKEY, R.stage + 1); h += '<p class="arc-unlock">Stage ' + (R.stage + 1) + " unlocked: " + esc(cfg.names[R.stage]) + "</p>"; }
  else if (R.stage < 3 && u <= R.stage) h += "<p>Score " + cfg.unlock[R.stage - 1] + "+ on this stage to unlock " + esc(cfg.names[R.stage]) + ".</p>";
  h += "</div>";
  h += '<div class="arc-hs"><h3>Top 25</h3><div class="arc-entry"></div><div class="arc-tbl"></div></div>';
  if (R.run.missed.length) {
    h += '<details class="arc-review" open><summary>Review: ' + R.run.missed.length + " missed question" + (R.run.missed.length === 1 ? "" : "s") + "</summary><ol>" + R.run.missed.map(function (m) {
      return "<li><p class=\"q\">" + esc(m.q) + "</p><p>Answer: <b class=\"ok\">" + esc(m.a) + "</b>" + (m.timeout ? " (time ran out)" : "") + "</p>" + (m.explain ? '<p class="qex">' + esc(m.explain) + "</p>" : "") + (m.standard ? '<p class="std">Standard: ' + esc(m.standard) + "</p>" : "") + "</li>";
    }).join("") + "</ol></details>";
  } else if (R.run.asked) h += '<p class="arc-review-ok">No missed questions this run: ' + R.run.right + " of " + R.run.asked + " correct.</p>";
  box.innerHTML = h;
  var btns = Array.prototype.filter.call(card.children, function (c) { return c.matches && c.matches("button, .btn"); });
  card.appendChild(box);
  var row = document.createElement("p"); row.className = "arc-btns"; btns.forEach(function (c, i) { if (i) row.appendChild(document.createTextNode(" ")); row.appendChild(c); }); if (btns.length) card.appendChild(row);
  var tbl = box.querySelector(".arc-tbl"), entry = box.querySelector(".arc-entry"), GID = "retro-" + ({ volley: "volley", links: "links", rally: "road-rally", lanes: "lanes" }[KEY] || KEY) + "-3d";
  var SS = window.FSGScores, devKey = "fsg-n64-dev-" + GID;
  function devRows() { try { return JSON.parse(localStorage.getItem(devKey) || "[]"); } catch (e) { return []; } }
  function devAdd(ini, sc, gr, lv) { var b = devRows(); b.push({ i: ini, s: sc, g: gr, l: lv }); b.sort(function (x, y) { return y.s - x.s; }); try { localStorage.setItem(devKey, JSON.stringify(b.slice(0, 25))); } catch (e) {} }
  function devHtml(note) {
    var b = devRows();
    return (note ? '<p class="arc-empty">' + note + "</p>" : "") + (b.length ? '<table class="arc-board"><tr><th>#</th><th>Initials</th><th>Grade</th><th>Course</th><th>Score</th></tr>' + b.map(function (e, i) {
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(e.i) + "</td><td>" + esc(SS ? SS.gradeLabel(e.g) : e.g) + "</td><td>" + esc(SS ? SS.levelShort(e.l) : e.l) + "</td><td>" + e.s + "</td></tr>";
    }).join("") + "</table>" : (note ? "" : '<p class="arc-empty">No scores yet on this device.</p>'));
  }
  if (SS && SS.enabled) { tbl.classList.add("fsg-lb"); SS.renderBoard(tbl, GID); } else tbl.innerHTML = devHtml();
  if (fin != null && fin > 0) {
    var G0 = "freshman", L0 = "fs1", I0 = "";
    try { G0 = localStorage.getItem("fsg-arc-grade") || G0; L0 = localStorage.getItem("fsg-arc-level") || L0; I0 = localStorage.getItem("fsg-arc-ini") || ""; } catch (e) {}
    var GR = SS ? SS.GRADES : [["freshman", "Freshman"], ["sophomore", "Sophomore"], ["junior", "Junior"], ["senior", "Senior"]];
    var LV = SS ? SS.LEVELS : [["fs1", "Forensic Science 1"], ["fs2", "Forensic Science 2"], ["as", "Advanced Studies"]];
    entry.innerHTML = '<div class="arc-save3"><label>Initials (3 letters) <input class="arc-ini" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AAA" aria-label="Three letter initials"></label>' +
      '<label>Grade <select class="arc-grade" aria-label="Grade">' + GR.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === G0 ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label>" +
      '<label>Course <select class="arc-level" aria-label="Course">' + LV.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === L0 ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label>" +
      '<button type="button" class="btn arc-save">Save score</button><p class="arc-msg" aria-live="polite"></p></div>';
    var inp = entry.querySelector("input"), sv = entry.querySelector(".arc-save"), msg = entry.querySelector(".arc-msg");
    inp.value = /^[A-Z]{3}$/.test(I0) ? I0 : "";
    inp.addEventListener("input", function () { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3); });
    var save = function () {
      var ini = inp.value, gr = entry.querySelector(".arc-grade").value, lv = entry.querySelector(".arc-level").value;
      if (SS ? SS.badIni(ini) : ini.length !== 3) { inp.focus(); msg.textContent = "Please type 3 letters for your initials."; return; }
      try { localStorage.setItem("fsg-arc-ini", ini); localStorage.setItem("fsg-arc-grade", gr); localStorage.setItem("fsg-arc-level", lv); } catch (e) {}
      sv.disabled = true; msg.textContent = "Saving...";
      var local = function (why) { devAdd(ini, fin, gr, lv); msg.textContent = "Saved on this device" + (why ? " (" + why + ")" : "") + "."; if (!(SS && SS.enabled)) tbl.innerHTML = devHtml(); sv.hidden = true; };
      if (!(SS && SS.enabled)) { local(""); R.sfx("score"); return; }
      SS.submit(GID, fin, ini, gr, lv).then(function (j) {
        if (j.ok) { msg.textContent = "Saved to the Top 25 list. Rank #" + j.rank + (j.rank > 25 ? " (just outside the top 25)" : "") + "."; sv.hidden = true; try { window.dispatchEvent(new Event("fsg-saved")); } catch (e) {} R.sfx("score"); }
        else if (j.status === 429) { msg.textContent = "Too many tries. Wait a minute and save again."; sv.disabled = false; }
        else local(j.status === 422 ? (j.error || "score not accepted") : "the Top 25 list is offline");
      });
    };
    sv.addEventListener("click", save);
    inp.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key === "Enter") save(); });
  }
  R.sfx(fin != null && fin > 0 ? "win" : "lose");
}

/* ---------- UI: stage select, settings, mute, pause, loading, landscape ---------- */
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function settingsHtml() {
  var s = R.settings;
  return '<div class="arc-set">' +
    '<label><span>Difficulty</span><select class="arc-diff" aria-label="Difficulty"><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label>' +
    '<label class="chk"><input type="checkbox" class="arc-red"' + (s.reduced ? " checked" : "") + '> Reduced motion (no camera shake or flashes)</label>' +
    '<label class="chk"><input type="checkbox" class="arc-snd"' + (!s.muted ? " checked" : "") + "> Sound effects</label>" +
    '<label class="chk"><input type="checkbox" class="arc-mus"' + (s.music ? " checked" : "") + "> Music</label></div>";
}
function bindSettings(root) {
  var d = root.querySelector(".arc-diff"); d.value = R.settings.diff;
  d.addEventListener("change", function () { R.settings.diff = d.value; R.save(); syncAll(); });
  root.querySelector(".arc-red").addEventListener("change", function (e) { R.settings.reduced = e.target.checked; R.save(); syncAll(); });
  root.querySelector(".arc-snd").addEventListener("change", function (e) { R.setMuted(!e.target.checked); syncAll(); });
  root.querySelector(".arc-mus").addEventListener("change", function (e) { R.setMusic(e.target.checked); syncAll(); });
}
function syncAll() {
  document.querySelectorAll(".arc-set").forEach(function (r) {
    r.querySelector(".arc-diff").value = R.settings.diff; r.querySelector(".arc-red").checked = R.settings.reduced;
    r.querySelector(".arc-snd").checked = !R.settings.muted; r.querySelector(".arc-mus").checked = R.settings.music;
  });
  document.body.classList.toggle("reduced-motion", !!R.settings.reduced);
}
R.playing = function () {
  var t = document.getElementById("title"), e = document.getElementById("end");
  return t && t.hidden && e && e.hidden;
};
R.pause = function (on) {
  var sh = window.TFRShell; if (!sh) return;
  if (on && (!R.playing() || document.querySelector(".qov"))) return;
  sh.paused = !!on; sh.keys = {}; sh.pressed = {};
  var ov = document.getElementById("arc-pause"); if (ov) ov.hidden = !on;
  R.sfx("pause");
  if (on) R.musicOff(); else if (R.settings.music) R.musicOn();
};
function buildUI() {
  var stage = document.getElementById("stage"); if (!stage) return;
  document.body.classList.toggle("reduced-motion", !!R.settings.reduced);
  /* loading */
  if (!document.getElementById("arc-load")) {
    var ld = el("div", "arc-load", '<div><b>Loading</b><span class="arc-bar"><i></i></span><small>Building the scene</small></div>'); ld.id = "arc-load"; stage.appendChild(ld);
    setTimeout(function () { ld.hidden = true; }, 9000);
  }
  /* corner buttons */
  var tools = el("div", "arc-tools");
  tools.innerHTML = '<button type="button" id="arc-mute" class="arc-tb" aria-pressed="' + (R.settings.muted ? "true" : "false") + '">' + (R.settings.muted ? "Sound off" : "Sound on") + '</button><button type="button" id="arc-pbtn" class="arc-tb" aria-label="Pause">Pause</button>';
  stage.appendChild(tools);
  tools.querySelector("#arc-mute").addEventListener("click", function (e) { e.stopPropagation(); unlockAudio(); R.setMuted(!R.settings.muted); syncAll(); });
  tools.querySelector("#arc-pbtn").addEventListener("click", function (e) { e.stopPropagation(); R.pause(!(window.TFRShell && window.TFRShell.paused)); });
  ["pointerdown", "touchstart"].forEach(function (ev) { tools.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
  /* pause overlay */
  var po = el("div", "overlay arc-pause", '<div class="card"><h2>Paused</h2>' + settingsHtml() + '<p class="arc-keys">Esc or P to resume</p><button type="button" class="btn arc-resume">Resume</button> <button type="button" class="btn btn--ghost arc-quit">Quit to title</button></div>');
  po.id = "arc-pause"; po.hidden = true; stage.appendChild(po); bindSettings(po);
  po.querySelector(".arc-resume").addEventListener("click", function () { R.pause(false); });
  po.querySelector(".arc-quit").addEventListener("click", function () { location.reload(); });
  /* title: stage select + settings */
  var tc = document.querySelector("#title .card"), startBtn = document.getElementById("start");
  if (tc && startBtn) {
    var u = R.unlocked(); if (R.stage > u) R.stage = u;
    var ss = el("div", "arc-stages");
    ss.innerHTML = '<span class="lbl">Stage</span>' + cfg.names.map(function (n, i) {
      var locked = i + 1 > u;
      return '<button type="button" class="arc-st' + (R.stage === i + 1 ? " on" : "") + '" data-st="' + (i + 1) + '"' + (locked ? ' disabled title="Score ' + cfg.unlock[i - 1] + '+ on stage ' + i + ' to unlock"' : "") + "><b>" + (i + 1) + "</b> " + esc(n) + (locked ? ' <small>locked: ' + cfg.unlock[i - 1] + "+</small>" : "") + "</button>";
    }).join("");
    tc.insertBefore(ss, startBtn);
    ss.querySelectorAll(".arc-st").forEach(function (b) { b.addEventListener("click", function () { if (b.disabled) return; R.stage = +b.dataset.st; lsSet(UKEY + "-sel", R.stage); ss.querySelectorAll(".arc-st").forEach(function (x) { x.classList.toggle("on", x === b); }); R.sfx("click"); }); });
    var det = el("details", "arc-settings", "<summary>Settings</summary>" + settingsHtml()); tc.insertBefore(det, startBtn.nextSibling); bindSettings(det);
    startBtn.addEventListener("click", function () { unlockAudio(); R.resetRun(); try { if (window.FSGScores && FSGScores.enabled) FSGScores.start(R.gid); } catch (e) {} R.sfx("click"); if (R.settings.music) setTimeout(R.musicOn, 50); }, true);
  }
  /* any button with "again" in an end card resets the run */
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("#end-card button");
    if (b && !b.closest(".arc-end")) { R.resetRun(); if (R.settings.music) setTimeout(R.musicOn, 50); }
  }, true);
  /* end observer */
  var end = document.getElementById("end");
  if (end && window.MutationObserver) new MutationObserver(function () { if (!end.hidden) setTimeout(onEnd, 0); }).observe(end, { attributes: true, attributeFilter: ["hidden"] });
  /* keys */
  window.addEventListener("keydown", function (e) {
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (document.querySelector(".qov")) return;
      var sh = window.TFRShell; if (!sh) return;
      if (sh.paused) R.pause(false); else if (R.playing()) R.pause(true);
    }
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && R.playing() && window.TFRShell && !window.TFRShell.paused) R.pause(true); });
  /* landscape prompt on touch phones in portrait */
  var touchDev = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
  if (touchDev) {
    var lp = el("div", "arc-rotate", '<span>Turn your phone sideways for a bigger view.</span><button type="button" aria-label="Dismiss">OK</button>'); lp.hidden = true;
    stage.appendChild(lp);
    var dismissed = false;
    lp.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); dismissed = true; lp.hidden = true; });
    var chk = function () { lp.hidden = dismissed || !(window.innerHeight > window.innerWidth && window.innerWidth < 760); };
    window.addEventListener("resize", chk); chk();
    document.body.classList.add("is-touch");
  }
}
R.loaded = function () { var l = document.getElementById("arc-load"); if (l) l.hidden = true; };
R.onBanner = function (color) {
  var sh = window.TFRShell;
  if (color === "#4ADE80") R.sfx("ding");
  else if (color === "#FF4D6D") { R.sfx("wrong"); if (sh) sh.shake(0.25); }
  else if (color === "#F27A1A") R.sfx("whoosh");
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { buildUI(); wrapAsk(); }); else { buildUI(); wrapAsk(); }
setTimeout(wrapAsk, 0);
})();
