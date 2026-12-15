/* Forensic Science Games: question source for the 3D review games (Retro Volley, Retro Links, Retro Road Rally, Retro Lanes).
   Replaces the TFR academic bank loader. Questions come from this site's semester exam topic banks
   (shared/topics/topics.js) through the shared topic picker (shared/topic-picker.js, window.FSGTopics).
   Keeps the same interface the games call: TFRAcademic.ask(stage, opts), .stats(), .mountPicker(host).
   No network calls. Stores nothing except what the topic picker already stores (the chosen topic id). */
(function () {
"use strict";
var A = window.TFRAcademic = {};
var st = { asked: 0, right: 0 };
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
A.esc = esc;
function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function T() { return window.FSGTopics; }
function label() { var t = T(); return t ? t.title(t.current()) : "All topics"; }

/* The topic picker itself is mounted above the game in <div id="fsg-topics">. Here we only show the current topic. */
A.mountPicker = function (host) {
  if (host) {
    var draw = function () { host.innerHTML = '<p class="acad-src">Semester exam topic: <b>' + esc(label()) + '</b>. Change it in the menu above the game.</p>'; };
    draw(); if (T()) T().onChange(draw);
  }
  return Promise.resolve();
};
A.next = function () {
  var t = T(); if (!t) return null;
  var m = t.nextMC({ prefer: "short" }); if (!m) return null;
  return { q: m.q, choices: m.opts.slice(), answer: m.ans, explain: m.explain || "", topic: m.topic };
};
A.ask = function (stage, opts) {
  opts = opts || {};
  var secs = opts.seconds || 15;
  var q = A.next();
  return new Promise(function (resolve) {
    var ov = document.createElement("div");
    ov.className = "qov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Topic question");
    if (!q) {
      ov.innerHTML = '<div class="qcard"><h3>Question</h3><p>No questions are loaded for this topic.</p><button class="btn" type="button">Continue</button></div>';
      stage.appendChild(ov);
      ov.querySelector("button").onclick = function () { ov.remove(); resolve({ correct: false, none: true }); };
      return;
    }
    var order = shuf(q.choices.map(function (_, i) { return i; }));
    st.asked++;
    var moment = opts.moment ? '<p class="qmoment">' + esc(opts.moment) + "</p>" : "";
    ov.innerHTML = '<div class="qcard">' + moment +
      '<div class="qtop"><span class="qtopic">' + esc(q.topic || label()) + '</span><span class="qtimer" aria-live="off">' + secs + 's</span></div>' +
      '<div class="qbar"><i></i></div>' +
      '<p class="qtext">' + esc(q.q) + '</p>' +
      '<div class="qchoices">' + order.map(function (ci, k) { return '<button type="button" class="qch" data-i="' + ci + '"><b>' + "ABCD".charAt(k) + "</b> " + esc(q.choices[ci]) + "</button>"; }).join("") + "</div>" +
      '<div class="qfb" hidden></div>' +
      '<p class="qkeys">Keys: 1-4 or A-D</p></div>';
    stage.appendChild(ov);
    var done = false, t0 = performance.now(), timer = null;
    var bar = ov.querySelector(".qbar i"), tl = ov.querySelector(".qtimer");
    function tick() {
      var left = Math.max(0, secs - (performance.now() - t0) / 1000);
      bar.style.width = (left / secs * 100) + "%";
      tl.textContent = Math.ceil(left) + "s";
      if (left <= 0) finish(-1);
    }
    timer = setInterval(tick, 100);
    function finish(pick) {
      if (done) return; done = true; clearInterval(timer);
      var correct = pick === q.answer;
      if (correct) st.right++;
      ov.querySelectorAll(".qch").forEach(function (b) {
        b.disabled = true;
        var i = +b.dataset.i;
        if (i === q.answer) b.classList.add("ok");
        else if (i === pick) b.classList.add("bad");
      });
      var fb = ov.querySelector(".qfb"); fb.hidden = false;
      var head = correct ? '<b class="ok">Correct.</b> ' + esc(opts.reward || "") : '<b class="bad">' + (pick < 0 ? "Time is up." : "Not quite.") + "</b> " + esc(opts.miss || "");
      fb.innerHTML = "<p>" + head + "</p>" + (correct ? "" : '<p>Answer: <b class="ok">' + esc(q.choices[q.answer]) + "</b></p>" + (q.explain ? '<p class="qex">' + esc(q.explain) + "</p>" : ""));
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "btn"; btn.textContent = "Continue";
      fb.appendChild(btn);
      function close() { window.removeEventListener("keydown", onKey2, true); ov.remove(); resolve({ correct: correct, timeout: pick < 0, q: q }); }
      btn.onclick = close;
      var onKey2 = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); close(); } else if (/^[1-4a-dA-D]$/.test(e.key)) { e.stopPropagation(); } };
      window.addEventListener("keydown", onKey2, true);
      if (correct) setTimeout(function () { if (ov.isConnected) close(); }, 1100);
      else setTimeout(function () { try { btn.focus(); } catch (e) {} }, 30);
    }
    ov.querySelectorAll(".qch").forEach(function (b) {
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      b.addEventListener("click", function (e) { e.stopPropagation(); finish(+b.dataset.i); });
    });
    var onKey = function (e) {
      if (done) { return; }
      var k = e.key, idx = -1;
      if (/^[1-4]$/.test(k)) idx = +k - 1; else if (/^[a-dA-D]$/.test(k)) idx = "abcd".indexOf(k.toLowerCase());
      if (idx >= 0 && idx < order.length) { e.preventDefault(); e.stopPropagation(); finish(order[idx]); }
      else if (k === " " || k.startsWith("Arrow")) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener("keydown", onKey, true);
    var obs = new MutationObserver(function () { if (!ov.isConnected) { window.removeEventListener("keydown", onKey, true); obs.disconnect(); } });
    obs.observe(stage, { childList: true });
    var f = ov.querySelector(".qch"); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 20);
  });
};
A.stats = function () { return { right: st.right, asked: st.asked, label: label() }; };
})();
