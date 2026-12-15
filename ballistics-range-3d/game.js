/* Ballistics Range 3D: an original N64/PS1 style firearms examiner target range. Paper targets, steel plates and clay pigeons only.
   Training rounds fly at 180 m/s, so gravity drop is visible at range. Correct answers add rounds and steady the sights; rifling-match rounds follow each stage. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, skyDome, Particles, labelTexture, blobShadow, evidenceMarker } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic;
const stage = shell.stage;
cam.far = 900; cam.updateProjectionMatrix();

const sky = skyDome(scene, { top: "#0f3a66", mid: "#5aa3c8", horizon: "#d9e8ef", bottom: "#6f8a4a", clouds: 11, radius: 400 });
scene.fog = new THREE.Fog(0xc9dde6, 90, 330);
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x5a4a30, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(15, 30, 10); scene.add(sun);
const parts = new Particles(scene, 600, 0.12);

/* ---------- range ---------- */
const grassTex = canvasTexture(64, 64, (c, w, h) => { c.fillStyle = "#5f8f3a"; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = Math.random() < 0.5 ? "#6b9c44" : "#527d32"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 2); } dither(c, w, h, 12); }, [40, 40]);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ map: grassTex })); ground.rotation.x = -Math.PI / 2; ground.position.z = -100; scene.add(ground);
const gravelTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#9a8f7c"; c.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { c.fillStyle = Math.random() < 0.5 ? "#aaa08c" : "#857a68"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); } dither(c, w, h, 10); }, [6, 20]);
const lanePad = new THREE.Mesh(new THREE.PlaneGeometry(24, 70), new THREE.MeshLambertMaterial({ map: gravelTex })); lanePad.rotation.x = -Math.PI / 2; lanePad.position.set(0, 0.01, -33); scene.add(lanePad);
const bermMat = new THREE.MeshLambertMaterial({ color: 0x7a5232, flatShading: true });
const berm = new THREE.Mesh(new THREE.BoxGeometry(60, 9, 8), bermMat); berm.position.set(0, 4.5, -62); scene.add(berm);
for (const sx of [-1, 1]) { const sb = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 70), bermMat); sb.position.set(sx * 17, 2.5, -30); scene.add(sb); }
for (let d = 10; d <= 50; d += 5) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.12), new THREE.MeshBasicMaterial({ color: d % 25 === 0 ? 0xf27a1a : 0xdddddd })); ln.rotation.x = -Math.PI / 2; ln.position.set(0, 0.02, -d); scene.add(ln); if (d % 5 === 0) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.6), new THREE.MeshBasicMaterial({ map: labelTexture(d + " m", "#0b1220", "#7EC8E3", 64, 28) })); sg.position.set(-13.5, 0.4, -d); scene.add(sg); } }
const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.9), new THREE.MeshLambertMaterial({ color: 0x6b4526, flatShading: true })); bench.position.set(0, 0.72, -0.9); scene.add(bench);
const roof = new THREE.Mesh(new THREE.BoxGeometry(26, 0.3, 4), new THREE.MeshLambertMaterial({ color: 0x2a3a5a })); roof.position.set(0, 3.4, 0.6); scene.add(roof);
const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.9), new THREE.MeshBasicMaterial({ map: labelTexture("FIREARMS EXAMINER RANGE  TARGETS ONLY", "#F27A1A", "#0b1220", 512, 30) })); sign.position.set(0, 3.05, -1.4); scene.add(sign);
for (let i = 0; i < 6; i++) { const m = evidenceMarker(i + 1, i % 2 ? "#7EC8E3" : "#F27A1A"); m.scale.setScalar(1.0); m.position.set(-3.5 + i * 1.4, 0.02, -7); scene.add(m); }
for (let i = 0; i < 18; i++) { const t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 3, 5), new THREE.MeshLambertMaterial({ color: 0x6b4526 })); tr.position.y = 1.5; t.add(tr); const tp = new THREE.Mesh(new THREE.ConeGeometry(3, 8, 6), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x2c6e33 : 0x347a38, flatShading: true })); tp.position.y = 6.5; t.add(tp); t.position.set(-60 + i * 7, 0, -80 - (i % 3) * 6); scene.add(t); }
for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(45 + (k % 3) * 12, 40 + (k % 4) * 10, 5), new THREE.MeshLambertMaterial({ color: 0x6d7f9a, flatShading: true })); m.position.set(-200 + k * 60, 12, -260); scene.add(m); }
// trap houses
const traps = [-11, 11].map((x) => { const h = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 2), new THREE.MeshLambertMaterial({ color: 0x3b4a66, flatShading: true })); h.position.set(x, 0.8, -24); scene.add(h); return h; });

/* ---------- targets ---------- */
const paperTex = canvasTexture(64, 64, (c, w, h) => {
  c.fillStyle = "#f4f1ea"; c.fillRect(0, 0, w, h);
  const rings = ["#ffffff", "#7EC8E3", "#ffffff", "#7EC8E3", "#0b1220", "#FF4D6D"];
  for (let i = 0; i < 6; i++) { c.fillStyle = rings[i]; c.beginPath(); c.arc(32, 32, 30 - i * 5, 0, 7); c.fill(); c.strokeStyle = "#0b1220"; c.lineWidth = 1; c.stroke(); }
});
const targets = [];
const ARC = window.TFRArcade;
/* arcade tier: target distance scale, sight sway scale, clay speed scale */
const TIER_P = [{ ds: 1, sw: 1, cs: 1 }, { ds: 1.3, sw: 1.3, cs: 1.15 }, { ds: 1.6, sw: 1.6, cs: 1.3 }];
const DIFF_S = { easy: 0.75, normal: 1, hard: 1.25 };
function TP() { return TIER_P[((ARC && ARC.stage) || 1) - 1]; }
function swMul() { return TP().sw * (DIFF_S[ARC ? ARC.diff() : "normal"] || 1); }
function paper(x, d, y) {
  d = Math.round(d * TP().ds);
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshLambertMaterial({ map: paperTex }));
  board.position.y = y; g.add(board);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, y, 0.08), new THREE.MeshLambertMaterial({ color: 0x6b4526 })); stand.position.y = y / 2 - 0.25; g.add(stand);
  g.position.set(x, 0, -d); scene.add(g);
  const t = { kind: "paper", g, board, r: 0.5, center: new THREE.Vector3(x, y, -d), alive: true, d };
  targets.push(t); return t;
}
function plate(x, d) {
  d = Math.round(d * TP().ds);
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), new THREE.MeshLambertMaterial({ color: 0x555555 })); post.position.y = 0.45; g.add(post);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14), new THREE.MeshLambertMaterial({ color: 0xff4d6d, flatShading: true })); disc.rotation.x = Math.PI / 2; disc.position.y = 1.2; g.add(disc);
  g.position.set(x, 0, -d); scene.add(g);
  const t = { kind: "plate", g, disc, r: 0.3, center: new THREE.Vector3(x, 1.2, -d), alive: true, d, rise: 0 };
  targets.push(t); return t;
}
function clay(fromLeft) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.05, 10), new THREE.MeshLambertMaterial({ color: 0xf27a1a, flatShading: true }));
  const x0 = fromLeft ? -11 : 11; m.position.set(x0, 1.7, -24); scene.add(m);
  const t = { kind: "clay", g: m, r: 0.3, center: m.position, alive: true, d: 24, v: new THREE.Vector3((fromLeft ? 1 : -1) * rand(5.5, 8) * TP().cs, rand(7.5, 9.5), rand(-1.5, 1)) };
  targets.push(t); return t;
}
function clearTargets() { targets.forEach((t) => scene.remove(t.g)); targets.length = 0; holes.forEach((h) => scene.remove(h)); holes.length = 0; }
const holes = [];
const holeGeo = new THREE.CircleGeometry(0.025, 6), holeMat = new THREE.MeshBasicMaterial({ color: 0x0b1220 });

/* ---------- bullets ---------- */
const V0 = 180, G = 9.8;
const bullets = [];
const tracerMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
function fireBullet(dir) {
  const p = cam.position.clone().addScaledVector(dir, 0.6); p.y -= 0.08;
  const geo = new THREE.BufferGeometry().setFromPoints([p.clone(), p.clone()]);
  const line = new THREE.Line(geo, tracerMat); line.frustumCulled = false; scene.add(line);
  bullets.push({ p, v: dir.clone().multiplyScalar(V0), life: 1.2, line, trail: p.clone() });
}
function segHit(a, b, c, r) {
  const ab = b.clone().sub(a), t = clamp(c.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1);
  const q = a.clone().addScaledVector(ab, t); return q.distanceTo(c) < r ? q : null;
}
function stepBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    const steps = 6, h = dt / steps;
    let done = false;
    for (let k = 0; k < steps && !done; k++) {
      const a = b.p.clone();
      b.v.y -= G * h; b.p.addScaledVector(b.v, h);
      for (const t of targets) {
        if (!t.alive) continue;
        if (t.kind === "paper") {
          const z = t.center.z;
          if ((a.z - z) * (b.p.z - z) <= 0) {
            const f = (a.z - z) / (a.z - b.p.z), q = a.clone().lerp(b.p, f);
            const dx = q.x - t.center.x, dy = q.y - t.center.y;
            if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { hitPaper(t, q, Math.hypot(dx, dy)); done = true; break; }
          }
        } else {
          if (t.kind === "plate" && t.rise < 0.9) continue;
          const q = segHit(a, b.p, t.center, t.r + 0.04);
          if (q) { (t.kind === "plate" ? hitPlate : hitClay)(t, q); done = true; break; }
        }
      }
      if (!done && (b.p.y <= 0 || b.p.z < -58)) { parts.burst(new THREE.Vector3(b.p.x, Math.max(0.05, b.p.y), Math.max(-58, b.p.z)), 6, 0x9a7a5a, 2, 8, 0.5); done = true; }
    }
    const pos = b.line.geometry.attributes.position.array;
    pos[0] = b.trail.x; pos[1] = b.trail.y; pos[2] = b.trail.z; pos[3] = b.p.x; pos[4] = b.p.y; pos[5] = b.p.z;
    b.line.geometry.attributes.position.needsUpdate = true;
    b.trail.lerp(b.p, 0.55);
    b.life -= dt;
    if (done || b.life <= 0) { scene.remove(b.line); b.line.geometry.dispose(); bullets.splice(i, 1); }
  }
}

/* ---------- state ---------- */
const STAGES = [
  { name: "Stage 1: paper targets", secs: 25, setup() { [[-4, 10, 1.3], [0, 10, 1.3], [4, 10, 1.3], [-5, 25, 1.5], [5, 25, 1.5], [-2.5, 50, 1.8], [2.5, 50, 1.8]].forEach(([x, d, y]) => paper(x, d, y)); } },
  { name: "Stage 2: steel plates", secs: 25, setup() { [[-6, 15], [-3, 20], [0, 25], [3, 30], [6, 35], [-4, 40], [4, 45]].forEach(([x, d]) => plate(x, d)); } },
  { name: "Stage 3: clay pigeons", secs: 30, setup() {} }
];
const S = { mode: "title", stage: 0, time: 0, score: 0, ammo: 0, mag: 0, reload: 0, shots: 0, hits: 0, ready: 0, steady: 0, cool: 0, clayT: 0, matches: 0, aim: new THREE.Vector2(0, 0.05), paperPts: 0 };
window.TFRGame = S;

/* crosshair and drop dot */
const xh = document.createElement("div");
xh.style.cssText = "position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;z-index:3;display:none";
xh.innerHTML = '<svg viewBox="0 0 34 34" width="34" height="34"><circle cx="17" cy="17" r="11" fill="none" stroke="#fff" stroke-width="2"/><circle cx="17" cy="17" r="11" fill="none" stroke="#0b1220" stroke-width="0.8"/><path d="M17 1v9M17 24v9M1 17h9M24 17h9" stroke="#FF4D6D" stroke-width="2.4"/><circle cx="17" cy="17" r="1.6" fill="#FF4D6D"/></svg>';
stage.appendChild(xh);
const dot = document.createElement("div");
dot.style.cssText = "position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#4ADE80;border:2px solid #0b1220;pointer-events:none;z-index:3;display:none";
stage.appendChild(dot);

function aimDir(sway) {
  const ndc = new THREE.Vector3(S.aim.x + (sway ? sway.x : 0), S.aim.y + (sway ? sway.y : 0), 0.5);
  ndc.unproject(cam); return ndc.sub(cam.position).normalize();
}
function sway(t) { const a = (S.steady > 0 ? 0.0025 : 0.012) * swMul(); return new THREE.Vector2(Math.sin(t * 1.3) * a + Math.sin(t * 3.1) * a * 0.4, Math.cos(t * 1.7) * a * 0.8); }

function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  Object.assign(S, { mode: "play", stage: 0, score: 0, ammo: 32, mag: 8, reload: 0, shots: 0, hits: 0, ready: 0, steady: 0, cool: 0, clayT: 0, matches: 0, paperPts: 0 });
  S.aim.set(0, 0.05); beginStage(0); shell.clearPressed();
}
function beginStage(i) {
  clearTargets(); S.stage = i; S.time = STAGES[i].secs; STAGES[i].setup(); S.mode = "play";
  shell.banner(STAGES[i].name + (i === 0 && ARC ? " (" + ARC.stageName() + ")" : ""), 1500, "#7EC8E3");
}
function endStage() {
  S.mode = "match";
  bullets.forEach((b) => scene.remove(b.line)); bullets.length = 0;
  riflingMatch().then((ok) => {
    if (ok) { S.matches++; S.score += 300; shell.banner("Rifling match: +300", 1200, "#4ADE80"); } else shell.banner("No match this time", 1200, "#FF4D6D");
    if (S.stage + 1 < STAGES.length) beginStage(S.stage + 1); else endGame();
  });
}
function endGame() {
  S.mode = "over"; xh.style.display = "none"; dot.style.display = "none"; clearTargets();
  const st = A.stats(), acc = S.shots ? Math.round(S.hits / S.shots * 100) : 0;
  S.score += st.right * 50 + acc * 5;
  const b = saveBest("range", S.score);
  document.getElementById("end-card").innerHTML = "<h2>Range report</h2>" +
    "<p>Hits: <b>" + S.hits + "</b> of " + S.shots + " shots (accuracy " + acc + "%). Rifling matches: " + S.matches + " of 3</p>" +
    "<p>Score: <b>" + S.score + "</b> (questions correct: " + st.right + " of " + st.asked + ")</p>" +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Shoot again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}

function scoreHit(pts, p, color, label) { shell.sfx(/^Clay/.test(label || "") ? "shatter" : /^Steel/.test(label || "") ? "ding" : "hit"); S.hits++; S.score += pts; parts.burst(p, 16, color, 3.5, 6, 0.6); if (label) shell.banner(label, 500, "#4ADE80"); }
function hitPaper(t, q, r) {
  const ring = Math.max(5, 10 - Math.floor(r / 0.083)), pts = ring * (t.d >= 50 ? 20 : t.d >= 25 ? 14 : 10);
  const h = new THREE.Mesh(holeGeo, holeMat); h.position.set(q.x, q.y, t.center.z + 0.01); scene.add(h); holes.push(h);
  S.paperPts += ring; scoreHit(pts, q, 0xffffff, ring + " ring at " + t.d + " m");
}
function hitPlate(t, q) { t.alive = false; t.fall = 0; scoreHit(150 + t.d * 3, q, 0xffffff, "Steel down"); }
function hitClay(t, q) { t.alive = false; scene.remove(t.g); parts.burst(q, 30, 0xf27a1a, 5, 9, 0.9); scoreHit(220, q, 0xff4d6d, "Clay broken"); }

let asking = false;
async function askLab() {
  if (asking || S.mode !== "play" || S.ready < 1) return;
  asking = true; S.ready = 0;
  const r = await A.ask(stage, { seconds: 12, moment: "Lab check: answer correctly for 5 rounds and steady sights", reward: "Rounds added. Sights steady, drop line on.", miss: "No bonus this time." });
  asking = false;
  if (r.correct) { S.ammo += 5; S.steady = 10; shell.banner("+5 rounds, steady aim", 900, "#4ADE80"); }
  shell.clearPressed();
}

/* rifling match: evidence bullet vs 4 test-fired bullets */
function striae(seed, noise) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const lines = []; for (let i = 0; i < 22; i++) lines.push([rnd(), 0.5 + rnd() * 2.2]);
  const c = document.createElement("canvas"); c.width = 120; c.height = 60; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, "#5a3a1a"); gr.addColorStop(0.5, "#c9894a"); gr.addColorStop(1, "#5a3a1a");
  g.fillStyle = gr; g.fillRect(0, 0, 120, 60);
  g.strokeStyle = "rgba(20,10,0,0.85)";
  for (const [x, w] of lines) { g.lineWidth = w; const xx = x * 120 + (noise ? (Math.random() - 0.5) * 1.5 : 0); g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx + 14, 60); g.stroke(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(i * 20 + 3, 0, 2, 60); }
  return c.toDataURL();
}
function riflingMatch() {
  return new Promise((resolve) => {
    const seeds = [0, 1, 2, 3].map(() => 1 + Math.floor(Math.random() * 1e6)), ans = Math.floor(Math.random() * 4);
    const ov = document.createElement("div"); ov.className = "qov";
    ov.innerHTML = '<div class="qcard"><p class="qmoment">Rifling match: which test-fired bullet came from the same barrel?</p>' +
      '<p style="text-align:center;margin:4px 0"><img alt="Evidence bullet striations" src="' + striae(seeds[ans], true) + '" width="240" height="120" style="image-rendering:pixelated;border:2px solid #FF4D6D;border-radius:6px;max-width:70%;height:auto"></p>' +
      '<p style="text-align:center;margin:2px 0;color:#c9d6ea;font-size:.85rem">Evidence bullet (red). Compare the land and groove striation spacing.</p>' +
      '<div class="qchoices">' + seeds.map((sd, i) => '<button type="button" class="qch" data-i="' + i + '"><b>' + (i + 1) + '</b> <img alt="Test bullet ' + (i + 1) + '" src="' + striae(sd, false) + '" width="120" height="60" style="vertical-align:middle;image-rendering:pixelated;border-radius:4px;max-width:70%;height:auto"></button>').join("") + "</div>" +
      '<div class="qfb" hidden></div><p class="qkeys">Keys: 1-4</p></div>';
    stage.appendChild(ov);
    let done = false;
    const finish = (i) => {
      if (done) return; done = true; window.removeEventListener("keydown", onKey, true);
      ov.querySelectorAll(".qch").forEach((b) => { b.disabled = true; const k = +b.dataset.i; if (k === ans) b.classList.add("ok"); else if (k === i) b.classList.add("bad"); });
      const fb = ov.querySelector(".qfb"); fb.hidden = false;
      fb.innerHTML = i === ans ? '<p><b class="ok">Match.</b> The striations line up: same barrel.</p>' : '<p><b class="bad">Not a match.</b> Test bullet ' + (ans + 1) + ' shares the evidence bullet\'s striation pattern.</p>';
      setTimeout(() => { ov.remove(); resolve(i === ans); }, 1500);
    };
    const onKey = (e) => { if (/^[1-4]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); finish(+e.key - 1); } };
    window.addEventListener("keydown", onKey, true);
    ov.querySelectorAll(".qch").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); finish(+b.dataset.i); }));
  });
}

/* pointer aiming */
function setAimFromEvent(e) {
  const r = stage.getBoundingClientRect();
  S.aim.set(clamp(((e.clientX - r.left) / r.width) * 2 - 1, -0.98, 0.98), clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -0.9, 0.95));
}
const isGameTarget = (e) => !(e.target.closest && e.target.closest(".tbtn,.card,.qov,button,select,a,label"));
let drag = null;
stage.addEventListener("pointermove", (e) => { if (S.mode !== "play" || !isGameTarget(e)) return; if (e.pointerType === "mouse" || drag) setAimFromEvent(e); });
stage.addEventListener("pointerdown", (e) => {
  if (S.mode !== "play" || !isGameTarget(e)) return;
  if (e.pointerType === "mouse") { setAimFromEvent(e); tryFire(); }
  else { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; setAimFromEvent(e); }
});
stage.addEventListener("pointerup", (e) => { if (drag && isGameTarget(e)) { const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y); if (moved < 12 && performance.now() - drag.t < 350) tryFire(); } drag = null; });

let fireQueued = false;
function tryFire() { fireQueued = true; }
function doFire(t) {
  if (S.cool > 0 || S.reload > 0) return;
  if (S.mag <= 0) { if (S.ammo > 0) startReload(); else shell.banner("Out of rounds: press Lab", 800, "#FF4D6D"); return; }
  S.mag--; S.shots++; S.cool = 0.2; shell.sfx("shoot"); shell.shake(0.06);
  fireBullet(aimDir(sway(t)));
  parts.burst(cam.position.clone().add(aimDir().multiplyScalar(0.8)).add(new THREE.Vector3(0, -0.1, 0)), 6, 0xf27a1a, 1.5, 0, 0.12);
  kick = 0.012;
  if (S.mag <= 0 && S.ammo > 0) startReload();
}
function startReload() { if (S.reload > 0 || S.mag >= 8 || S.ammo <= 0) return; S.reload = 1.1; shell.sfx("click"); }
let kick = 0;

function predictImpact() {
  // simulate a bullet along the current aim until it crosses the plane of the nearest target in line, or 50 m
  const dir = aimDir(), p = cam.position.clone().addScaledVector(dir, 0.6), v = dir.multiplyScalar(V0);
  let zStop = -50, best = 1e9;
  for (const t of targets) { if (!t.alive) continue; const s = t.center.clone().project(cam); const d = Math.hypot(s.x - S.aim.x, s.y - S.aim.y); if (d < 0.12 && d < best) { best = d; zStop = t.center.z; } }
  for (let i = 0; i < 200 && p.z > zStop; i++) { const h = 1 / 600; v.y -= G * h; p.addScaledVector(v, h); }
  return p.project(cam);
}

function update(dt) {
  const t = performance.now() / 1000;
  parts.update(dt); stepBullets(dt);
  if (S.mode === "play") {
    S.time -= dt; S.ready = Math.min(1, S.ready + dt / 8); S.steady = Math.max(0, S.steady - dt); S.cool = Math.max(0, S.cool - dt);
    if (S.reload > 0) { S.reload -= dt; if (S.reload <= 0) { const n = Math.min(8 - S.mag, S.ammo); S.mag += n; S.ammo -= n; } }
    const ax = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0), ay = (shell.down("ArrowUp", "w") ? 1 : 0) - (shell.down("ArrowDown", "s") ? 1 : 0);
    S.aim.x = clamp(S.aim.x + ax * dt * 0.7, -0.98, 0.98); S.aim.y = clamp(S.aim.y + ay * dt * 0.7, -0.9, 0.95);
    if (shell.hit(" ", "Enter", "j")) fireQueued = true;
    if (shell.hit("r")) startReload();
    if (shell.hit("q", "e", "n")) askLab();
    if (fireQueued) { fireQueued = false; doFire(t); }
    // stage-specific motion
    for (const tg of targets) {
      if (tg.kind === "plate") {
        if (tg.alive) { tg.rise = Math.min(1, tg.rise + dt * 2); tg.disc.position.y = 0.3 + tg.rise * 0.9; tg.center.y = tg.disc.position.y; }
        else if (tg.fall < 1) { tg.fall = Math.min(1, tg.fall + dt * 3); tg.disc.rotation.x = Math.PI / 2 + tg.fall * 1.4; tg.disc.position.y = 1.2 - tg.fall * 0.7; }
      } else if (tg.kind === "clay" && tg.alive) {
        tg.v.y -= 9.8 * dt * 0.8; tg.g.position.addScaledVector(tg.v, dt); tg.g.rotation.y += dt * 12;
        if (tg.g.position.y < 0) { tg.alive = false; scene.remove(tg.g); }
      }
    }
    if (S.stage === 1 && targets.every((x) => !x.alive)) { S.time = Math.min(S.time, 0.01); S.score += 200; }
    if (S.stage === 2) { S.clayT -= dt; if (S.clayT <= 0) { S.clayT = rand(1.2, 2.0) / TP().cs; clay(Math.random() < 0.5); } }
    if (S.time <= 0) endStage();
    // crosshair
    const sw = sway(t), r = stage.getBoundingClientRect();
    xh.style.display = "block"; xh.style.left = ((S.aim.x + sw.x + 1) / 2 * r.width) + "px"; xh.style.top = ((1 - (S.aim.y + sw.y)) / 2 * r.height) + "px";
    if (S.steady > 0) { const p = predictImpact(); dot.style.display = "block"; dot.style.left = ((p.x + 1) / 2 * r.width) + "px"; dot.style.top = ((1 - p.y) / 2 * r.height) + "px"; } else dot.style.display = "none";
  } else if (S.mode !== "match") { xh.style.display = "none"; dot.style.display = "none"; }
  // camera: slight look toward the aim point plus recoil
  kick = Math.max(0, kick - dt * 0.08);
  cam.position.set(0, 1.55, 0.2);
  cam.rotation.set(0.02 + S.aim.y * 0.08 + kick * 4, -S.aim.x * 0.12, 0, "YXZ");
  sky.position.set(0, 0, 0);
  const qs = A.stats();
  shell.setHud('<span class="h sky">' + (S.mode === "play" ? Math.max(0, Math.ceil(S.time)) + " s" : "--") + '</span><span class="h">Stage ' + (S.stage + 1) + '/3</span><span class="h org">Mag ' + S.mag + ' | ' + S.ammo + (S.reload > 0 ? " reloading" : "") + '</span><span class="h">Score ' + S.score + '</span><span class="h ' + (S.ready >= 1 ? "grn" : "") + '">Lab ' + (S.ready >= 1 ? "ready" : Math.round(S.ready * 100) + "%") + '</span>' + (S.steady > 0 ? '<span class="h grn">Steady ' + Math.ceil(S.steady) + 's</span>' : "") + '<span class="h grn">Q ' + qs.right + '/' + qs.asked + '</span>');
}

A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
// idle title scene: a few targets to look at
STAGES[0].setup();
shell.start(update);
