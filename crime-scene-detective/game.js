/* Crime Scene Detective: a choose-your-own-adventure about processing a fictional crime scene. */
(function () {
  "use strict";
  var A = window.FSGA, D = window.FSGCSD, g, S, view = null;
  var ROOT = document.getElementById("ga-root");

  /* ---------- pixel scenes (inline SVG, drawn in code) ---------- */
  function R(x, y, w, h, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; }
  var ART = {
    street: R(0, 0, 64, 24, "#7EC8E3") + R(0, 18, 64, 6, "#3a8f4a") + R(12, 8, 30, 12, "#d9c9a8") + R(10, 6, 34, 2, "#8a3b2e") + R(13, 4, 28, 2, "#8a3b2e") + R(17, 2, 20, 2, "#8a3b2e") + R(25, 13, 5, 7, "#6b4226") + R(16, 11, 5, 4, "#cfeaf6") + R(34, 11, 5, 4, "#cfeaf6") + R(2, 17, 60, 1, "#F2D21A") + R(6, 17, 4, 1, "#111") + R(18, 17, 4, 1, "#111") + R(30, 17, 4, 1, "#111") + R(44, 17, 4, 1, "#111") + R(54, 17, 4, 1, "#111") + R(50, 10, 8, 6, "#2f6fb5") + R(51, 8, 6, 2, "#2f6fb5") + R(52, 16, 2, 2, "#111") + R(56, 16, 2, 2, "#111"),
    yard: R(0, 0, 64, 24, "#9aa6b5") + R(4, 3, 14, 4, "#6b7482") + R(8, 1, 12, 4, "#6b7482") + R(40, 2, 16, 4, "#6b7482") + R(44, 0, 10, 4, "#6b7482") + R(8, 8, 1, 3, "#7EC8E3") + R(14, 9, 1, 3, "#7EC8E3") + R(46, 8, 1, 3, "#7EC8E3") + R(52, 9, 1, 3, "#7EC8E3") + R(0, 12, 64, 12, "#3a8f4a") + R(10, 16, 44, 6, "#6b4226") + R(18, 17, 3, 2, "#2e1b0f") + R(18, 20, 3, 2, "#2e1b0f") + R(24, 18, 3, 2, "#2e1b0f") + R(24, 21, 2, 1, "#2e1b0f") + R(40, 18, 4, 3, "#cfeaf6") + R(41, 19, 1, 1, "#BB0000"),
    door: R(0, 0, 64, 24, "#d9c9a8") + R(20, 2, 24, 22, "#6b4226") + R(24, 5, 16, 8, "#7EC8E3") + R(30, 5, 1, 4, "#fff") + R(33, 8, 1, 5, "#fff") + R(36, 6, 1, 3, "#fff") + R(38, 16, 3, 3, "#c9c9c9") + R(19, 14, 3, 6, "#f2d6a2") + R(18, 13, 1, 2, "#f2d6a2") + R(46, 4, 14, 2, "#cfcfcf") + R(46, 4, 2, 6, "#F27A1A"),
    bedroom: R(0, 0, 64, 24, "#cdb8e3") + R(0, 19, 64, 5, "#8a6a4a") + R(34, 6, 24, 13, "#8a5a2b") + R(37, 3, 12, 3, "#f2c14e") + R(37, 3, 12, 1, "#fff6c9") + R(40, 2, 6, 1, "#d9a02b") + R(2, 10, 22, 9, "#4d7cfe") + R(2, 8, 6, 3, "#fff") + R(52, 8, 4, 2, "#cfeaf6"),
    lab: R(0, 0, 64, 24, "#dfe6ee") + R(0, 17, 64, 7, "#8a96a6") + R(6, 9, 8, 8, "#4d7cfe") + R(8, 6, 4, 3, "#2e3a5c") + R(4, 15, 12, 2, "#2e3a5c") + R(26, 8, 14, 9, "#2e3a5c") + R(28, 10, 10, 5, "#2EE6FF") + R(46, 10, 4, 7, "#35B26B") + R(52, 12, 4, 5, "#F27A1A") + R(58, 11, 3, 6, "#BB0000")
  };
  function art(k) { return '<svg class="csd-art" data-scene="' + A.esc(String(k || "")) + '" viewBox="0 0 64 24" role="img" aria-label="Scene illustration" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid slice">' + (ART[k] || ART.street) + "</svg>"; }

  /* ---------- fingerprint pattern illustration (simple ridge-flow drawings) ---------- */
  function ridgeSvg(p) {
    var s = "", i, y;
    if (p === "arch") { for (i = 0; i < 8; i++) { y = 108 - i * 11; s += '<path d="M6 ' + y + " C42 " + y + " 42 " + (y - 30) + " 60 " + (y - 30) + " C78 " + (y - 30) + " 78 " + y + " 114 " + y + '"/>'; } }
    else if (p === "loop") { for (i = 0; i < 6; i++) { var r = 7 + i * 9; s += '<path d="M116 ' + (62 - r) + " H62 A" + r + " " + r + " 0 0 0 62 " + (62 + r) + " H116" + '"/>'; } s += '<path d="M116 12 H6 M116 112 H6"/>'; }
    else { for (i = 0; i < 6; i++) { var rr = 5 + i * 10; s += '<ellipse cx="60" cy="62" rx="' + rr + '" ry="' + (rr * 0.92) + '"/>'; } s += '<path d="M6 20 Q30 6 54 10 M114 20 Q90 6 66 10 M6 108 Q30 118 54 114 M114 108 Q90 118 66 114"/>'; }
    return '<figure class="csd-print"><svg viewBox="0 0 120 124" role="img" aria-label="Latent print ridge flow, illustration" fill="none" stroke="#1b1b1b" stroke-width="2.2" stroke-linecap="round">' + s + "</svg><figcaption>Latent print lift (illustration of ridge flow)</figcaption></figure>";
  }

  /* ---------- state ---------- */
  function newState() {
    var cul = Math.floor(Math.random() * 3), sg = Math.floor(Math.random() * 3);
    return { culprit: cul, sgt: sg, porous: Math.random() < 0.5, ev: {}, contam: 0, chain: false, rain: false, yardLost: false, yardTrampled: false, bias: false, homeowner: false, noPPE: false, q: [], n: 0, pick: null, lessons: [], good: 0, total: 0 };
  }

  function chips() {
    var n = 0, k; for (k in S.ev) n++;
    var clean = S.contam === 0 && !S.chain;
    return '<div class="csd-chips"><span>Decision ' + (S.n + 1) + '</span><span>Evidence collected: ' + n + ' of 5 kinds</span><span class="' + (clean ? "csd-ok" : "csd-warn") + '">Scene integrity: ' + (clean ? "clean" : "at risk") + "</span></div>";
  }

  function stage(h) { g.stage.innerHTML = h; }
  function toTop() { try { window.scrollTo({ top: g.root.getBoundingClientRect().top + window.scrollY - 70 }); } catch (e) {} }

  /* ---------- screens ---------- */
  function briefing() {
    S = newState();
    stage('<div class="csd-card">' + art("street") + '<div class="ga-meta">Fictional case 26-0412</div><h2 class="cf-t">Crime Scene Detective</h2>' +
      '<p class="cf-scene">You are the crime scene investigator called to 412 Larkspur Lane. Someone broke into a house while the owner was away. You will make about 15 choices: secure the scene, document it, search, collect, package and hand over the evidence. Wrong choices teach you the right way. The lab results at the end decide whether the case holds up.</p>' +
      '<p class="cf-scene csd-note">Everything in this game is fictional. No real people or places. Nothing graphic. Each play is a little different.</p>' +
      '<button type="button" class="ga-btn ga-big" id="csd-go" data-key="1">Start the case</button></div>');
    document.getElementById("csd-go").addEventListener("click", function () { next(); });
  }

  var PRE = { arrive: 1, homeowner: 1, safety: 1, safetyfix: 1, walk: 1, notes: 1, pack: 1, custody: 1 };
  function next() {
    var id;
    if (!S.cur) id = "arrive";
    else if (PRE[S.cur]) id = D.N[S.cur].next(S);
    else id = S.q.shift() || "pack";
    show(id);
  }

  function show(id) {
    var nd = D.N[id], opts = A.shuffle(nd.opts(S)), h;
    if (id === "printid") { /* keep options in a fixed, predictable order */ opts = nd.opts(S); }
    if (id === "lab") { opts = nd.opts(S); }
    S.cur = id; view = { id: id, opts: opts };
    h = '<div class="csd-card">' + art(nd.img) + chips() + '<div class="ga-meta">' + A.esc(nd.area) + '</div><h2 class="cf-t">' + A.esc(nd.title) + "</h2>";
    if (id === "lab") {
      h += '<p class="cf-scene">' + A.esc(nd.text(S)) + '</p><div class="cf-ev">' + D.labLines(S).map(function (l) { return '<div class="cf-e"><b>' + A.esc(l[0]) + "</b><span>" + A.esc(l[1]) + "</span></div>"; }).join("");
      var miss = ["shoe", "dna", "trace", "tool", "print"].filter(function (k) { return !S.ev[k]; }).length;
      if (miss) h += '<div class="cf-e csd-miss"><b>Not collected or not usable</b><span>' + miss + " of 5 kinds of evidence gave no usable results.</span></div>";
      h += '</div><div class="cf-ev">' + D.SUS.map(function (s) { return '<div class="cf-e csd-sus"><b>Suspect: ' + A.esc(s.n) + "</b><span>" + A.esc(s.d) + "</span></div>"; }).join("") + '</div><p class="cf-scene csd-note">Sergeant Alvarez: "I still think it was ' + A.esc(D.SUS[S.sgt].n) + '." Decide what the evidence supports.</p>';
    } else {
      h += '<p class="cf-scene">' + A.esc(nd.text(S)) + "</p>";
      if (id === "printid") h += ridgeSvg(D.SUS[S.culprit].pat);
    }
    h += '<div class="ga-opts ga-1col">' + opts.map(function (o, i) { return '<button type="button" class="ga-btn cf-o" data-key="' + (i + 1) + '" data-i="' + i + '"><kbd>' + (i + 1) + "</kbd>" + A.esc(o.t) + "</button>"; }).join("") + "</div></div>";
    stage(h);
    Array.prototype.forEach.call(g.stage.querySelectorAll("[data-i]"), function (b) { b.addEventListener("click", function () { choose(+b.getAttribute("data-i"), b); }); });
    toTop();
  }

  function choose(i, btn) {
    var nd = D.N[view.id], o = view.opts[i], best = null;
    view.opts.forEach(function (x) { if (x.g === "best" && !best) best = x; });
    Array.prototype.forEach.call(g.stage.querySelectorAll("[data-i]"), function (b) { var j = +b.getAttribute("data-i"), x = view.opts[j]; b.disabled = true; if (x.g === "best") b.classList.add("ga-ok"); else if (b === btn) b.classList.add("ga-bad"); else b.classList.add("ga-dim"); });
    if (o.set) o.set(S);
    S.n++; S.total += 100; S.good += o.pts;
    if (o.pts > 0) g.good(o.pts, btn); else g.bad(btn);
    if (o.g !== "best") S.lessons.push({ w: nd.title, t: o.fb });
    var label = o.g === "best" ? "Best practice." : o.g === "ok" ? "Acceptable, but not the best." : "Not recommended.";
    var w = document.createElement("div"); w.className = "cf-why"; w.innerHTML = "<b>" + label + "</b> " + A.esc(o.fb) + (o.g !== "best" && best ? '<span class="csd-best"><b>Best choice:</b> ' + A.esc(best.t) + "</span>" : "");
    g.stage.querySelector(".csd-card").appendChild(w);
    var done = view.id === "lab";
    var n = document.createElement("button"); n.type = "button"; n.className = "ga-btn ga-big"; n.textContent = done ? "See what happens" : "Continue"; n.setAttribute("data-key", "Enter");
    n.addEventListener("click", function () { if (done) finish(); else next(); });
    g.stage.querySelector(".csd-card").appendChild(n); n.focus({ preventScroll: true });
    try { n.scrollIntoView({ block: "nearest" }); } catch (e) {}
  }

  /* ---------- endings ---------- */
  function endingId() {
    var v = 0, k; for (k in S.ev) v++;
    var hurt = S.chain ? "chain" : S.contam >= 2 ? "contam" : null;
    if (S.pick === -1) return (!hurt && v >= 3) ? "slow" : "careful";
    if (S.pick !== S.culprit) return "wrong";
    if (S.chain) return "chain";
    if (S.contam >= 2) return "contam";
    if (v >= 4 && S.contam === 0) return "exemplary";
    if (v >= 3) return "solved";
    return "weak";
  }
  function finish() {
    var id = endingId(), e = D.ENDINGS[id], v = 0, k; for (k in S.ev) v++;
    if (e.bonus) g.setScore(g.score + e.bonus);
    var lines = [A.esc(e.d), "Procedure points: " + (S.total ? Math.round(S.good / S.total * 100) : 0) + "% of the best possible. Usable evidence: " + v + " of 5 kinds. Bonus for the ending: " + e.bonus + "."];
    var ex = document.createElement("div"); ex.className = "csd-lessons";
    var seen = {}, L = S.lessons.filter(function (x) { if (seen[x.w]) return false; seen[x.w] = 1; return true; }).slice(0, 6);
    ex.innerHTML = L.length ? "<h3>Lessons to remember</h3><ul>" + L.map(function (x) { return "<li><b>" + A.esc(x.w) + ":</b> " + A.esc(x.t) + "</li>"; }).join("") + "</ul>" : "<h3>Lessons to remember</h3><p>No procedure mistakes this time. Try again with a different suspect and see if the results hold.</p>";
    if (id === "wrong" || id === "chain" || id === "contam") { var tip = document.createElement("p"); tip.className = "csd-tip"; tip.textContent = id === "wrong" ? "Tip: read the lab results line by line and compare each to the suspects." : id === "chain" ? "Tip: every handoff needs a signed, dated chain of custody entry." : "Tip: wear protective gear and package every item separately."; ex.appendChild(tip); }
    g.end(e.t, lines, ex);
  }

  /* ---------- boot ---------- */
  g = new A.Game({ id: "crime-scene-detective", root: ROOT, diffs: false, streak: false, onStart: function () { briefing(); } });
  window.FSGCSD.game = g; window.FSGCSD.art = art; /* used by storylines.js */
  g.start();
  window.FSGCSD.peek = function () { return { id: view && view.id, grades: view && view.opts.map(function (o) { return o.g; }), state: S }; };
  window.FSGCSD.pick = function (i) { var b = g.stage.querySelector('[data-i="' + i + '"]'); if (b) b.click(); };
})();
