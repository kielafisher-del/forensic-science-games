/* Evidence Express 3D: an original side-view N64/PS1 style motocross race. Carry the evidence case down a dirt track full of jumps,
   manage engine heat, and reach the crime lab before the chain-of-custody clock runs out. Correct answers cool the engine and fire a lab turbo. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, skyDome, Particles, smoothCam, labelTexture, blobShadow, evidenceMarker } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic;
const stage = shell.stage;
cam.far = 900; cam.updateProjectionMatrix();

const sky = skyDome(scene, { top: "#123f6b", mid: "#5fa8d6", horizon: "#e6d2b0", bottom: "#8a5a34", clouds: 10, radius: 420 });
scene.fog = new THREE.Fog(0xd8c6a6, 80, 320);
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x6b4a30, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(-20, 30, 25); scene.add(sun);
const parts = new Particles(scene, 500, 0.32);

/* ---------- track ---------- */
const LEN = 1500, LANES = 4, LANE_W = 2.4, HALF = LANES * LANE_W / 2;
const laneZ = (i) => -HALF + LANE_W * (i + 0.5);
// ramps: [start x, up length, top length, down length, height]
const RAMPS = [];
const MUD = [];   // [x0, x1, lane]
const COOL = [];  // [x0, x1] cooling strips across all lanes
(function layout() {
  let x = 60;
  const kinds = [[6, 0, 6, 1.6], [9, 0, 14, 3.2], [7, 5, 7, 2.2], [4, 0, 4, 1.0], [10, 2, 18, 4.2], [5, 0, 9, 1.8]];
  let k = 0;
  while (x < LEN - 80) {
    const r = kinds[(k * 7 + 3) % kinds.length]; k++;
    RAMPS.push([x, r[0], r[1], r[2], r[3]]);
    x += r[0] + r[1] + r[2] + 18 + ((k * 13) % 5) * 6;
    if (k % 3 === 0) { MUD.push([x - 10, x - 2, k % LANES]); }
    if (k % 4 === 0) { COOL.push([x - 14, x - 10]); }
  }
})();
const CHECK = [400, 800, 1150];
function groundAt(x) {
  for (const [s, u, t, d, h] of RAMPS) {
    if (x < s || x > s + u + t + d) continue;
    if (x < s + u) return h * (x - s) / u;
    if (x < s + u + t) return h;
    return h * (1 - (x - s - u - t) / d);
  }
  return 0;
}
function slopeAt(x) { return (groundAt(x + 0.15) - groundAt(x - 0.15)) / 0.3; }
function mudAt(x, lane) { return MUD.some(([a, b, l]) => x >= a && x <= b && l === lane); }
function coolAt(x) { return COOL.some(([a, b]) => x >= a && x <= b); }

const dirtTex = canvasTexture(64, 64, (c, w, h) => {
  c.fillStyle = "#9a6338"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) { c.fillStyle = Math.random() < 0.5 ? "#a8703f" : "#8a5530"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 2, 1); }
  for (let l = 1; l < LANES; l++) { c.fillStyle = "rgba(255,255,255,0.75)"; c.fillRect(0, Math.round(h * l / LANES), w, 1); }
  dither(c, w, h, 12);
});
dirtTex.wrapS = THREE.RepeatWrapping; dirtTex.wrapT = THREE.ClampToEdgeWrapping;
const sideTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#6e4426"; c.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 7) { c.fillStyle = "#5c381e"; c.fillRect(0, y, w, 2); } dither(c, w, h, 14); });
sideTex.wrapS = sideTex.wrapT = THREE.RepeatWrapping;

function buildTrack() {
  const step = 0.5, n = Math.ceil((LEN + 60) / step);
  const top = [], topUv = [], side = [], sideUv = [];
  for (let i = 0; i < n; i++) {
    const x0 = -30 + i * step, x1 = x0 + step, y0 = groundAt(x0), y1 = groundAt(x1);
    const u0 = x0 / 8, u1 = x1 / 8;
    top.push(x0, y0, HALF, x1, y1, HALF, x1, y1, -HALF, x0, y0, HALF, x1, y1, -HALF, x0, y0, -HALF);
    topUv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    side.push(x0, -3, HALF, x1, -3, HALF, x1, y1, HALF, x0, -3, HALF, x1, y1, HALF, x0, y0, HALF);
    sideUv.push(u0, 0, u1, 0, u1, (y1 + 3) / 4, u0, 0, u1, (y1 + 3) / 4, u0, (y0 + 3) / 4);
  }
  const mk = (pos, uv, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); scene.add(m); return m; };
  mk(top, topUv, new THREE.MeshLambertMaterial({ map: dirtTex }));
  mk(side, sideUv, new THREE.MeshLambertMaterial({ map: sideTex }));
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 400, 120), new THREE.MeshLambertMaterial({ color: 0x5f8f3a }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(LEN / 2, -3.01, 0); scene.add(grass);
  const infield = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 400, 30), new THREE.MeshLambertMaterial({ color: 0x8a5a34 }));
  infield.rotation.x = -Math.PI / 2; infield.position.set(LEN / 2, -0.02, -HALF - 15); scene.add(infield);
  // mud patches and cooling strips
  for (const [a, b, l] of MUD) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, LANE_W * 0.9), new THREE.MeshLambertMaterial({ color: 0x4a2e18 })); m.rotation.x = -Math.PI / 2; m.position.set((a + b) / 2, groundAt((a + b) / 2) + 0.03, laneZ(l)); scene.add(m); }
  const coolTex = labelTexture(">> COOL >>", "#7EC8E3", "#0b1220", 128, 32);
  for (const [a, b] of COOL) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b - a, HALF * 2), new THREE.MeshLambertMaterial({ map: coolTex })); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.PI / 2; m.position.set((a + b) / 2, 0.04, 0); scene.add(m); }
  // checkpoint and finish arches
  const arch = (x, text, color) => {
    const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0x2a3a5a, flatShading: true });
    for (const sz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), mat); p.position.set(0, 3.5, sz * (HALF + 0.6)); g.add(p); }
    const b = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + 1.6, 1.4), new THREE.MeshBasicMaterial({ map: labelTexture(text, color, "#0b1220", 256, 28), side: THREE.DoubleSide }));
    b.rotation.y = Math.PI / 2; b.position.y = 6.6; g.add(b);
    g.position.set(x, groundAt(x), 0); scene.add(g);
  };
  CHECK.forEach((x, i) => arch(x, "CUSTODY CHECKPOINT " + (i + 1), "#4ADE80"));
  arch(LEN, "CRIME LAB INTAKE", "#7EC8E3");
  // crowd stands, fences, banners, lab building
  const standMat = new THREE.MeshLambertMaterial({ color: 0x3b4a66, flatShading: true });
  const cols = [0x7ec8e3, 0xf27a1a, 0xff4d6d, 0xffffff, 0x4ade80];
  for (let x = -20; x < LEN + 60; x += 40) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(34, 3, 6), standMat); st.position.set(x, 1.5, -HALF - 22); scene.add(st);
    for (let k = 0; k < 18; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.6), new THREE.MeshLambertMaterial({ color: cols[(((k + Math.round(x / 40)) % cols.length) + cols.length) % cols.length] })); p.position.set(x - 15 + k * 1.8, 3.4, -HALF - 21 + (k % 2) * 1.2); p.userData.bob = Math.random() * 6; scene.add(p); crowd.push(p); }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshBasicMaterial({ map: labelTexture(x % 80 === 0 ? "EVIDENCE EXPRESS" : "CHAIN OF CUSTODY", x % 80 === 0 ? "#F27A1A" : "#7EC8E3", "#0b1220", 256, 30) }));
    ban.position.set(x, 1.4, -HALF - 18.9); scene.add(ban);
    const fence = new THREE.Mesh(new THREE.BoxGeometry(40, 0.9, 0.15), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })); fence.position.set(x, 0.45, -HALF - 0.5); scene.add(fence);
  }
  for (let i = 0; i < 40; i++) { const m = evidenceMarker(i % 9 + 1, i % 2 ? "#7EC8E3" : "#F27A1A"); m.scale.setScalar(1.6); m.position.set(30 + i * 37, 0, -HALF - 3); scene.add(m); }
  for (let i = 0; i < 26; i++) { const t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 3, 5), new THREE.MeshLambertMaterial({ color: 0x6b4526 })); tr.position.y = 1.5; t.add(tr); const tp = new THREE.Mesh(new THREE.ConeGeometry(3, 7, 6), new THREE.MeshLambertMaterial({ color: 0x2c6e33, flatShading: true })); tp.position.y = 6; t.add(tp); t.position.set(i * 62, -3, -HALF - 40 - (i % 3) * 8); scene.add(t); }
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(50 + (k % 3) * 15, 50 + (k % 4) * 12, 5), new THREE.MeshLambertMaterial({ color: 0x6d7f9a, flatShading: true })); m.position.set(-100 + k * 130, 15, -230); scene.add(m); }
  const lab = new THREE.Group();
  const w = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 12), new THREE.MeshLambertMaterial({ color: 0xdfe7f2, flatShading: true })); w.position.y = 6; lab.add(w);
  const band = new THREE.Mesh(new THREE.BoxGeometry(30.2, 1.4, 12.2), new THREE.MeshLambertMaterial({ color: 0x7ec8e3 })); band.position.y = 9.5; lab.add(band);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 2), new THREE.MeshBasicMaterial({ map: labelTexture("CRIME LAB", "#0b1220", "#7EC8E3", 256, 32) })); sign.position.set(0, 9.5, 6.15); lab.add(sign);
  lab.position.set(LEN + 30, 0, -HALF - 12); scene.add(lab);
}
const crowd = [];
buildTrack();

/* ---------- rider and bike ---------- */
function bike(body, suit) {
  const g = new THREE.Group(), pivot = new THREE.Group(); g.add(pivot);
  const mBody = new THREE.MeshLambertMaterial({ color: body, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x151515, flatShading: true });
  const mSuit = new THREE.MeshLambertMaterial({ color: suit, flatShading: true }), white = new THREE.MeshLambertMaterial({ color: 0xf2f5fa, flatShading: true });
  for (const x of [-0.75, 0.75]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 6, 12), dark); w.position.set(x, 0.42, 0); pivot.add(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 6), white); hub.rotation.x = Math.PI / 2; hub.position.set(x, 0.42, 0); pivot.add(hub); }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.3), mBody); frame.position.set(0, 0.85, 0); pivot.add(frame);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.42), mBody); tank.position.set(0.25, 1.05, 0); pivot.add(tank);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), white); fork.position.set(0.68, 0.8, 0); fork.rotation.z = 0.35; pivot.add(fork);
  const bars = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.7), dark); bars.position.set(0.55, 1.25, 0); pivot.add(bars);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.35, 0.4), white); plate.position.set(0.82, 1.05, 0); pivot.add(plate);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.6, 6), white); exhaust.rotation.z = Math.PI / 2; exhaust.position.set(-0.5, 0.75, 0.2); pivot.add(exhaust);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.38), mSuit); torso.position.set(0.0, 1.45, 0); torso.rotation.z = -0.35; pivot.add(torso);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mBody); helmet.position.set(0.18, 1.9, 0); pivot.add(helmet);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: 0x0b1220 })); visor.position.set(0.36, 1.9, 0); pivot.add(visor);
  const kase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.32), new THREE.MeshLambertMaterial({ color: 0xc8ced8, flatShading: true })); kase.position.set(-0.35, 1.45, 0); pivot.add(kase);
  for (const z of [-0.12, 0.12]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.14), mSuit); leg.position.set(0.05, 1.0, z * 2.2); leg.rotation.z = 0.6; pivot.add(leg); }
  /* v3 detail: seat, fenders, arms and gloves on the bars, goggles, boots, side number plates, chain guard */
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.3), dark); seat.position.set(-0.2, 1.06, 0); pivot.add(seat);
  const ff = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.22), white); ff.position.set(0.85, 0.95, 0); ff.rotation.z = -0.25; pivot.add(ff);
  const rf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.24), mBody); rf.position.set(-0.75, 1.0, 0); rf.rotation.z = 0.3; pivot.add(rf);
  for (const z of [-0.18, 0.18]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.11, 0.11), mSuit); arm.position.set(0.32, 1.45, z * 1.4); arm.rotation.z = -0.55; pivot.add(arm);
    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), white); glove.position.set(0.55, 1.28, z * 1.9); pivot.add(glove);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.14), dark); boot.position.set(0.22, 0.72, z * 2.4); pivot.add(boot);
    const np = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshBasicMaterial({ map: labelTexture(body === 0x7ec8e3 ? "E1" : "R", "#ffffff", "#0b1220", 32, 20), side: THREE.DoubleSide })); np.position.set(-0.55, 0.95, z * 0.95); pivot.add(np);
  }
  const gog = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.34), new THREE.MeshBasicMaterial({ color: 0xf27a1a })); gog.position.set(0.39, 1.95, 0); pivot.add(gog);
  const chain = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.04), dark); chain.position.set(-0.35, 0.5, -0.16); pivot.add(chain);
  const sh = blobShadow(0.9, 0.35); sh.scale.set(1.6, 0.6, 1); g.add(sh);
  g.userData = { pivot, shadow: sh };
  return g;
}
const me = bike(0x7ec8e3, 0x0f2a44); scene.add(me);
const rivals = [];
[[0xf27a1a, 0x3a1d08], [0xff4d6d, 0x3a0f18], [0x4ade80, 0x123d2a]].forEach(([b, s]) => { const r = bike(b, s); r.userData.st = {}; scene.add(r); rivals.push(r); });

/* ---------- state ---------- */
const G = 26, START_TIME = 36;
const ARC = window.TFRArcade;
const STAGE_P = [{ time: 38, riv: [17, 21], heat: 0.85 }, { time: 36, riv: [19, 23], heat: 1 }, { time: 34, riv: [22, 26], heat: 1.2 }];
const DIFF_R = { easy: 0.92, normal: 1, hard: 1.06 }, DIFF_T = { easy: 1.12, normal: 1, hard: 0.92 };
function SP() { return STAGE_P[((ARC && ARC.stage) || 1) - 1]; }
function dk() { return ARC ? ARC.diff() : "normal"; }
const S = { mode: "title", x: 0, y: 0, vy: 0, v: 0, lane: 1, z: laneZ(1), air: false, pitch: 0, heat: 0, over: 0, crash: 0, time: START_TIME, cp: 0, labTurbo: 0, ready: 0, asked: 0, jumps: 0, crashes: 0, score: 0, elapsed: 0 };
window.TFRGame = S;

function resetRivals() {
  rivals.forEach((r, i) => { r.userData.st = { x: 8 + i * 14, lane: (i + 2) % LANES, v: 0, y: 0, vy: 0, air: false, base: rand(SP().riv[0], SP().riv[1]) * (DIFF_R[dk()] || 1), crash: 0 }; });
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  Object.assign(S, { mode: "play", x: 0, y: 0, vy: 0, v: 0, lane: 1, z: laneZ(1), air: false, pitch: 0, heat: 0, over: 0, crash: 0, time: Math.round(SP().time * (DIFF_T[dk()] || 1)), cp: 0, labTurbo: 0, asked: 0, jumps: 0, crashes: 0, score: 0, elapsed: 0, cam: false });
  resetRivals(); shell.clearPressed(); shell.banner("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : "Deliver the evidence"), 1300, "#7EC8E3");
}
function endGame(done) {
  S.mode = "over";
  const st = A.stats();
  S.score = Math.round(S.x) + S.jumps * 40 + (done ? 1500 + Math.round(S.time) * 30 : 0) + st.right * 60 - S.crashes * 50;
  S.score = Math.max(0, S.score);
  const b = saveBest("moto", S.score);
  document.getElementById("end-card").innerHTML = "<h2>" + (done ? "Evidence delivered to the lab" : "Chain-of-custody clock expired") + "</h2>" +
    "<p>Track: <b>" + Math.round(S.x) + " m</b> of " + LEN + " m. Clean jumps: " + S.jumps + ". Crashes: " + S.crashes + "</p>" +
    "<p>Score: <b>" + S.score + "</b> (questions correct: " + st.right + " of " + st.asked + ")</p>" +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Race again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}

let asking = false;
async function askLab() {
  if (asking || S.mode !== "play" || S.ready < 1) return;
  asking = true; S.ready = 0;
  const r = await A.ask(stage, { seconds: 12, moment: "Lab turbo: answer correctly to cool the engine and boost", reward: "Engine cooled. Lab turbo engaged.", miss: "No turbo. Keep riding." });
  asking = false;
  if (r.correct) { S.heat = 0; S.over = 0; S.labTurbo = 3.5; shell.banner("Lab turbo", 900, "#4ADE80"); }
  shell.clearPressed();
}

function crash(why) {
  if (S.crash > 0) return;
  S.crash = 1.6; S.crashes++; S.v = 0; S.air = false; S.vy = 0; S.y = groundAt(S.x);
  shell.banner(why, 1100, "#FF4D6D"); shell.sfx("crash"); shell.shake(0.9); shell.flash("#FF4D6D", 0.4);
  parts.burst(new THREE.Vector3(S.x, S.y + 0.8, S.z), 30, 0xa8703f, 6, 12, 0.9);
}

function physics(o, dt, gas, turbo, pitchIn, isMe) {
  const g0 = groundAt(o.x);
  if (o.crash > 0) { o.crash -= dt; o.v = 0; if (isMe) S.pitch += dt * 9; if (o.crash <= 0 && isMe) S.pitch = 0; return; }
  let maxV = turbo ? 34 : 25;
  const lane = o.lane;
  if (!o.air && mudAt(o.x, lane)) maxV = 11;
  if (gas) o.v += (turbo ? 22 : 14) * dt; else o.v -= 8 * dt;
  if (o.v > maxV) o.v = Math.max(maxV, o.v - 30 * dt);
  o.v = Math.max(0, o.v);
  const nx = o.x + o.v * dt;
  if (!o.air) {
    const s0 = slopeAt(o.x), s1 = slopeAt(nx), gn = groundAt(nx);
    // leave the ground at a crest when the ground drops away under the bike
    if (s0 > 0.05 && s1 < s0 - 0.05 && o.v > 6) { o.air = true; o.vy = o.v * s0 * 0.95; o.x = nx; o.y = groundAt(o.x - o.v * dt) ; }
    else { o.x = nx; o.y = gn; o.vy = 0; }
    if (isMe && !o.air) S.pitch += (Math.atan(slopeAt(o.x)) - S.pitch) * Math.min(1, dt * 12);
  } else {
    o.x = nx; o.vy -= G * dt; o.y += o.vy * dt;
    if (isMe) S.pitch = clamp(S.pitch + pitchIn * 2.6 * dt - Math.sign(S.pitch) * Math.min(Math.abs(S.pitch), 0.25 * dt), -1.3, 1.3);
    const gy = groundAt(o.x);
    if (o.y <= gy) {
      o.y = gy; o.air = false;
      if (isMe) {
        const want = Math.atan(slopeAt(o.x)), err = Math.abs(S.pitch - want);
        if (err > 0.5) crash(S.pitch > want ? "Landed on the back wheel: crash" : "Nose-dive landing: crash");
        else { if (o.vy < -6) { S.jumps++; shell.sfx("bounce"); shell.shake(0.18); parts.burst(new THREE.Vector3(o.x, gy + 0.2, S.z), 14, 0xa8703f, 4, 10, 0.6); if (err < 0.2) { o.v += 4; shell.banner("Clean landing", 600, "#4ADE80"); } } S.pitch = want; }
      }
      o.vy = 0;
    }
  }
}

function update(dt) {
  const t = performance.now() / 1000;
  parts.update(dt);
  crowd.forEach((p) => { p.position.y = 3.4 + Math.abs(Math.sin(t * 5 + p.userData.bob)) * 0.25; });
  if (S.mode === "play") {
    S.elapsed += dt; S.time -= dt; S.ready = Math.min(1, S.ready + dt / 9);
    if (S.time <= 0) { S.time = 0; endGame(false); }
    if (shell.hit("ArrowUp", "w") && !S.air && S.crash <= 0) S.lane = Math.max(0, S.lane - 1);
    if (shell.hit("ArrowDown", "s") && !S.air && S.crash <= 0) S.lane = Math.min(LANES - 1, S.lane + 1);
    if (shell.hit("q", "n", "e")) askLab();
    const gas = shell.down("j", " ", "ArrowRight", "d") || shell.down("k", "Shift");
    let turbo = shell.down("k", "Shift") && S.over <= 0;
    if (S.labTurbo > 0) { S.labTurbo -= dt; turbo = true; }
    if (S.over > 0) { S.over -= dt; if (S.over <= 0) { S.heat = 40; shell.banner("Engine cooled. Ride on", 800, "#7EC8E3"); } }
    if (turbo && S.labTurbo <= 0) S.heat += 26 * SP().heat * dt; else S.heat -= 9 * dt;
    if (coolAt(S.x) && !S.air) S.heat -= 80 * dt;
    S.heat = clamp(S.heat, 0, 100);
    if (S.heat >= 100 && S.over <= 0) { S.over = 2.5; S.v *= 0.3; shell.banner("Engine overheated", 1200, "#FF4D6D"); }
    const pitchIn = (shell.down("ArrowLeft", "a") ? 1 : 0) - (shell.down("ArrowRight", "d") ? 1 : 0) * (S.air ? 1 : 0);
    physics(S, dt, gas && S.over <= 0, turbo, pitchIn, true);
    S.z += (laneZ(S.lane) - S.z) * Math.min(1, dt * 10);
    // turbo exhaust and dust
    if (S.v > 8 && !S.air && Math.random() < 0.6) parts.burst(new THREE.Vector3(S.x - 0.9, S.y + 0.2, S.z), 1, 0xb07a48, 1.5, 3, 0.5, { x: -2, y: 0.5, z: 0 });
    if (turbo && S.v > 5) parts.burst(new THREE.Vector3(S.x - 1.0, S.y + 0.75, S.z + 0.2), 2, S.labTurbo > 0 ? 0x4ade80 : 0xf27a1a, 1.5, -1, 0.3, { x: -5, y: 0, z: 0 });
    if (S.heat > 80 && Math.random() < 0.3) parts.burst(new THREE.Vector3(S.x, S.y + 1.2, S.z), 1, 0xdddddd, 1, -2, 0.8);
    // rivals
    for (const r of rivals) {
      const u = r.userData.st;
      physics(u, dt, true, false, 0, false);
      if (u.v > u.base) u.v = u.base;
      if (u.air && u.y <= groundAt(u.x) + 0.01) u.air = false;
      if (Math.abs(u.x - S.x) < 1.6 && u.lane === S.lane && Math.abs(u.y - S.y) < 1 && S.crash <= 0 && S.x < u.x) crash("Bumped a rival: crash");
    }
    if (S.cp < CHECK.length && S.x >= CHECK[S.cp]) { S.cp++; S.time += 15; shell.banner("Custody checkpoint " + S.cp + ": +15 s", 1300, "#4ADE80"); shell.sfx("checkpoint"); parts.burst(new THREE.Vector3(S.x + 2, S.y + 4, 0), 50, 0x4ade80, 8, 6, 1.0); }
    if (S.x >= LEN) endGame(true);
  } else if (S.mode === "title") { S.x = (S.x + 10 * dt) % 400; S.y = groundAt(S.x); S.pitch = Math.atan(slopeAt(S.x)); }

  // place models
  me.position.set(S.x, S.y, S.z);
  me.userData.pivot.rotation.z = S.pitch;
  me.userData.pivot.position.y = 0;
  me.userData.shadow.position.set(0, groundAt(S.x) - S.y + 0.03, 0);
  me.visible = !(S.crash > 0 && Math.floor(t * 12) % 2 === 0);
  for (const r of rivals) {
    const u = r.userData.st;
    r.visible = S.mode === "play";
    if (!r.visible) continue;
    r.position.set(u.x, u.y, laneZ(u.lane));
    r.userData.pivot.rotation.z = u.air ? Math.atan(u.vy / Math.max(1, u.v)) * 0.6 : Math.atan(slopeAt(u.x));
    r.userData.shadow.position.set(0, groundAt(u.x) - u.y + 0.03, 0);
  }
  // side camera
  const lead = clamp(S.v * 0.25, 0, 7);
  const cp = new THREE.Vector3(S.x + lead + 2, Math.max(4.5, S.y * 0.6 + 4.5), 17);
  const look = new THREE.Vector3(S.x + lead + 3, S.y * 0.5 + 1.5, 0);
  if (!S.cam) { cam.position.copy(cp); S.cam = true; }
  smoothCam(cam, cp, look, dt, 0.002);
  sky.position.set(cam.position.x, 0, cam.position.z);

  const qs = A.stats();
  const heatCls = S.over > 0 || S.heat > 80 ? "red" : S.heat > 55 ? "org" : "grn";
  shell.setHud('<span class="h sky">' + Math.max(0, Math.ceil(S.time)) + ' s</span><span class="h">' + Math.round(S.v * 3.6) + ' km/h</span><span class="h org">' + Math.round(S.x) + ' / ' + LEN + ' m</span><span class="h ' + heatCls + '">Heat ' + Math.round(S.heat) + '%' + (S.over > 0 ? " OVERHEAT" : "") + '</span><span class="h ' + (S.ready >= 1 ? "grn" : "") + '">Lab ' + (S.ready >= 1 ? "ready" : Math.round(S.ready * 100) + "%") + '</span><span class="h grn">Q ' + qs.right + '/' + qs.asked + '</span>');
}

A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
shell.start(update);
