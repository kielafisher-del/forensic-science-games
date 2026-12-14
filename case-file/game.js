/* Forensic Case File: read the evidence, pick the supported conclusion. Fictional cases only. */
(function () {
  "use strict";
  var A = window.FSGA, CASES = window.FSGCASES || [];
  var g, list, k, right;
  function show() {
    var c = list[k];
    var h = '<div class="ga-meta">Fictional case ' + (k + 1) + " of " + list.length + " &middot; " + c.d + '</div><h2 class="cf-t">' + A.esc(c.title) + '</h2><p class="cf-scene">' + A.esc(c.scene) + '</p><div class="cf-ev">' +
      c.ev.map(function (e) { return '<div class="cf-e"><b>' + A.esc(e[0]) + "</b><span>" + A.esc(e[1]) + "</span></div>"; }).join("") + '</div><p class="ga-q" style="min-height:0">' + A.esc(c.q) + '</p><div class="ga-opts ga-1col">' +
      c.opts.map(function (o, i) { return '<button type="button" class="ga-btn cf-o" data-key="' + (i + 1) + '" data-i="' + i + '"><kbd>' + (i + 1) + "</kbd>" + A.esc(o) + "</button>"; }).join("") + "</div>";
    g.stage.innerHTML = h;
    Array.prototype.forEach.call(g.stage.querySelectorAll("[data-i]"), function (b) { b.addEventListener("click", function () { answer(+b.getAttribute("data-i"), b); }); });
  }
  function answer(i, btn) {
    var c = list[k], ok = i === c.a;
    Array.prototype.forEach.call(g.stage.querySelectorAll("[data-i]"), function (b) { var j = +b.getAttribute("data-i"); b.disabled = true; if (j === c.a) b.classList.add("ga-ok"); else if (b === btn) b.classList.add("ga-bad"); else b.classList.add("ga-dim"); });
    if (ok) { right++; g.good(100 + Math.min(g.streak, 5) * 20, btn); } else g.bad(btn);
    var w = document.createElement("div"); w.className = "cf-why"; w.innerHTML = "<b>" + (ok ? "Correct." : "Not supported.") + "</b> " + A.esc(c.why);
    g.stage.appendChild(w);
    var n = document.createElement("button"); n.type = "button"; n.className = "ga-btn ga-big"; n.textContent = k + 1 < list.length ? "Next case" : "Finish"; n.setAttribute("data-key", "Enter");
    n.addEventListener("click", function () { k++; if (k < list.length) { show(); window.scrollTo({ top: g.root.getBoundingClientRect().top + window.scrollY - 70 }); } else g.end("Case files closed", ["Supported conclusions: " + right + " of " + list.length]); });
    g.stage.appendChild(n); n.focus({ preventScroll: true });
  }
  var st = document.createElement("style");
  st.textContent = ".cf-t{color:#fff;margin:2px 0 6px;font-size:clamp(19px,5vw,25px)}.cf-scene{color:#eee!important;font-family:Georgia,serif;font-size:15px;line-height:1.45;margin:0 0 8px}.cf-ev{display:grid;gap:6px;margin:0 0 6px}.cf-e{background:#fff;color:#0A0C0F;border:2px solid #0A0C0F;border-left:8px solid #7EC8E3;border-radius:8px;padding:6px 10px;font-size:14px;line-height:1.35}.cf-e b{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#1F4E79}.cf-o{text-align:left;font-size:clamp(14px,3.6vw,16px);line-height:1.3}.cf-why{background:#2a2430;border:2px solid #4a4250;border-radius:8px;padding:10px;margin-top:10px;font-family:Georgia,serif;font-size:15px;line-height:1.45}";
  document.head.appendChild(st);
  g = new A.Game({ id: "case-file", root: "#ga-root", onStart: function () { list = A.shuffle(CASES.filter(function (c) { return c.d === g.diff; })); k = 0; right = 0; show(); } });
  g.start();
})();
