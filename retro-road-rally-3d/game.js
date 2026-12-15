/* Retro Road Rally 3D: Evidence Run. N64/PS1 style road race: drive the evidence van to the crime lab before the chain-of-custody clock runs out. Timed questions unlock nitro. v2: vehicles face their heading, sky dome, particles, smooth chase camera. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, skyDome, Particles, smoothCam, labelTexture, blobShadow } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic;
const stage = shell.stage;

const sky = skyDome(scene, { top: "#2b1d4f", mid: "#c75f45", horizon: "#f2a36b", bottom: "#b9824f", cloud: "rgba(255,214,190,0.7)", clouds: 7, radius: 420 });
const FOG = 0xe39a6a;
scene.fog = new THREE.Fog(FOG, 70, 300);
scene.add(new THREE.HemisphereLight(0xffe6cc, 0x6b4a30, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(-10, 20, 10); scene.add(sun);

cam.far = 900; cam.updateProjectionMatrix();
const parts = new Particles(scene, 400, 0.45);
const ROAD_W = 12, SEG = 8, NSEG = 70, FINISH = 5000, CHECK = [1250, 2500, 3750], START_TIME = 60;
const roadTex = canvasTexture(32, 32, (c, w, h) => {
  c.fillStyle = "#4a4a55"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) { c.fillStyle = Math.random() < 0.5 ? "#55555f" : "#404049"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); }
  c.fillStyle = "#f27a1a"; c.fillRect(14, 2, 3, 12);
  dither(c, w, h, 10);
}, [1, 1]);
roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
const groundTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#b9824f"; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { c.fillStyle = Math.random() < 0.5 ? "#c9915c" : "#a8733f"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 2, 1); } dither(c, w, h, 12); }, [1, 1]);
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;

function curveAt(z) { return Math.sin(z * 0.0041) * 60 + Math.sin(z * 0.0017 + 1.3) * 90 + Math.sin(z * 0.009) * 12; }
function slopeAt(z) { return (curveAt(z + 2) - curveAt(z - 2)) / 4; }
/* yaw so a model whose nose points to -z faces down the road: direction (dx/dz, -1) */
function yawAt(z) { return -Math.atan(slopeAt(z)); }
function hillAt(z) { return Math.sin(z * 0.006) * 2.2 + Math.sin(z * 0.0023) * 3; }

function strip(tex, halfW, color) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(NSEG * 6 * 3), uv = new Float32Array(NSEG * 6 * 2);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, color: color || 0xffffff, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.userData.halfW = halfW; scene.add(m); return m;
}
const road = strip(roadTex, ROAD_W / 2);
const groundL = strip(groundTex, 160), groundR = strip(groundTex, 160);

function updateStrip(mesh, z0, side) {
  const pos = mesh.geometry.attributes.position.array, uv = mesh.geometry.attributes.uv.array;
  const hw = mesh.userData.halfW;
  let k = 0, u = 0;
  for (let i = 0; i < NSEG; i++) {
    const za = z0 + i * SEG, zb = za + SEG;
    const xa = curveAt(za), xb = curveAt(zb), ya = hillAt(za), yb = hillAt(zb);
    let la, ra, lb, rb, off = 0.0;
    if (side === 0) { la = xa - hw; ra = xa + hw; lb = xb - hw; rb = xb + hw; }
    else if (side < 0) { la = xa - hw - ROAD_W / 2; ra = xa - ROAD_W / 2; lb = xb - hw - ROAD_W / 2; rb = xb - ROAD_W / 2; }
    else { la = xa + ROAD_W / 2; ra = xa + hw + ROAD_W / 2; lb = xb + ROAD_W / 2; rb = xb + hw + ROAD_W / 2; }
    const dy = side === 0 ? 0.02 : 0;
    const v0 = za / 8, v1 = zb / 8, us = side === 0 ? 1 : 12;
    const quad = [[la, ya + dy, -za, 0, v0], [ra, ya + dy, -za, us, v0], [lb, yb + dy, -zb, 0, v1], [ra, ya + dy, -za, us, v0], [rb, yb + dy, -zb, us, v1], [lb, yb + dy, -zb, 0, v1]];
    for (const q of quad) { pos[k * 3] = q[0]; pos[k * 3 + 1] = q[1]; pos[k * 3 + 2] = q[2]; uv[k * 2] = q[3]; uv[k * 2 + 1] = q[4]; k++; }
  }
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.uv.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

/* scenery pools */
const scenery = [];
function rock() { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(1.5, 4), 0), new THREE.MeshLambertMaterial({ color: Math.random() < 0.5 ? 0xa35a3a : 0x8c4a30, flatShading: true })); return m; }
function cactus() { const g = new THREE.Group(); const mat = new THREE.MeshLambertMaterial({ color: 0x3f8a4a, flatShading: true }); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 4, 6), mat); t.position.y = 2; g.add(t); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 5), mat); a.position.set(0.8, 2.4, 0); a.rotation.z = -0.6; g.add(a); return g; }
function sign() { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3, 4), new THREE.MeshLambertMaterial({ color: 0x555555 })); p.position.y = 1.5; g.add(p); const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 0.1), new THREE.MeshLambertMaterial({ color: 0x7ec8e3 })); b.position.y = 3; g.add(b); return g; }
for (let i = 0; i < 48; i++) { const o = i % 3 === 0 ? cactus() : i % 5 === 0 ? sign() : rock(); o.userData.z = 0; o.userData.side = i % 2 ? 1 : -1; o.userData.off = rand(9, 40); scene.add(o); scenery.push(o); }
const mountains = [];
for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(rand(30, 60), rand(30, 55), 5), new THREE.MeshLambertMaterial({ color: 0x9a5a44, flatShading: true, fog: false })); m.userData.ox = -250 + i * 55; scene.add(m); mountains.push(m); }

function car(color) {
  const g = new THREE.Group();
  const body = new THREE.MeshLambertMaterial({ color, flatShading: true });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 4.2), body); b.position.y = 0.65; g.add(b);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2.0), new THREE.MeshLambertMaterial({ color: 0x1b2a40, flatShading: true })); cabin.position.set(0, 1.2, -0.2); g.add(cabin);
  const wm = new THREE.MeshLambertMaterial({ color: 0x151515 });
  for (const [x, z] of [[-1.0, 1.3], [1.0, 1.3], [-1.0, -1.3], [1.0, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.35, 8), wm); w.rotation.z = Math.PI / 2; w.position.set(x, 0.42, z); g.add(w); }
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: 0xff4d6d })); tl.position.set(0, 0.75, 2.12); g.add(tl);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 4.2), new THREE.MeshLambertMaterial({ color: 0xffffff })); stripe.position.y = 0.96; g.add(stripe);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(0, 0.7, -2.12); g.add(hl);
  const sh = blobShadow(1.4, 0.3); sh.scale.set(0.8, 1.6, 1); sh.position.y = 0.04; g.add(sh);
  return g;
}
function van() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xf2f5fa, flatShading: true });
  const sky = new THREE.MeshLambertMaterial({ color: 0x7ec8e3, flatShading: true });
  const glass = new THREE.MeshLambertMaterial({ color: 0x14243a, flatShading: true });
  const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 4.6), white); b.position.set(0, 1.25, 0.25); g.add(b);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 1.2), white); hood.position.set(0, 0.85, -2.3); g.add(hood);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 0.08), glass); ws.position.set(0, 1.6, -2.0); ws.rotation.x = -0.35; g.add(ws);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.3, 4.62), sky); band.position.set(0, 1.0, 0.25); g.add(band);
  const lbl = labelTexture("CRIME LAB", "#7EC8E3", "#0b1220", 128, 24);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), new THREE.MeshBasicMaterial({ map: lbl })); p.position.set(sx * 1.115, 1.6, 0.3); p.rotation.y = sx * Math.PI / 2; g.add(p); }
  const bar = new THREE.Group(); bar.position.set(0, 2.12, -1.0); g.add(bar);
  const lr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.4), new THREE.MeshBasicMaterial({ color: 0xff4d6d })); lr.position.x = -0.4; bar.add(lr);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.4), new THREE.MeshBasicMaterial({ color: 0x7ec8e3 })); lb.position.x = 0.4; bar.add(lb);
  g.userData.lights = [lr, lb];
  const wm = new THREE.MeshLambertMaterial({ color: 0x151515, flatShading: true });
  for (const [x, z] of [[-1.05, -1.7], [1.05, -1.7], [-1.05, 1.6], [1.05, 1.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.38, 10), wm); w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); g.add(w); }
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.05), new THREE.MeshBasicMaterial({ color: 0xff4d6d })); tl.position.set(0, 0.9, 2.56); g.add(tl);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(0, 0.95, -2.92); g.add(hl);
  /* v3 detail: bumpers, grille, mirrors, roof rack, rear door seam, hubcaps, side windows */
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a3340, flatShading: true });
  const chrome = new THREE.MeshLambertMaterial({ color: 0xb8c4d0, flatShading: true });
  const fb = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.3, 0.3), dark); fb.position.set(0, 0.55, -2.95); g.add(fb);
  const rb = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.3, 0.3), dark); rb.position.set(0, 0.55, 2.62); g.add(rb);
  const gr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.06), dark); gr.position.set(0, 0.78, -2.92); g.add(gr);
  for (const sx of [-1, 1]) {
    const mi = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.22), dark); mi.position.set(sx * 1.22, 1.55, -1.85); g.add(mi);
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ color: 0x14243a })); sw.position.set(sx * 1.112, 1.65, -1.25); sw.rotation.y = sx * Math.PI / 2; g.add(sw);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 3.6), chrome); rail.position.set(sx * 0.9, 2.1, 0.5); g.add(rail);
  }
  for (let i = 0; i < 3; i++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.08), chrome); cr.position.set(0, 2.12, -0.4 + i * 1.2); g.add(cr); }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.3, 0.02), dark); seam.position.set(0, 1.3, 2.57); g.add(seam);
  for (const [x, z] of [[-1.25, -1.7], [1.25, -1.7], [-1.25, 1.6], [1.25, 1.6]]) { const hc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 8), chrome); hc.rotation.z = Math.PI / 2; hc.position.set(x, 0.45, z); g.add(hc); }
  const sh = blobShadow(1.6, 0.35); sh.scale.set(0.8, 1.6, 1); sh.position.y = 0.04; g.add(sh);
  return g;
}
const me = van(); scene.add(me);
/* headlight beams for the night stage */
const beams = new THREE.Group(); me.add(beams); beams.visible = false;
{ const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute([-1.0, 0, -2.9, 1.0, 0, -2.9, 4.2, 0, -20, -1.0, 0, -2.9, 4.2, 0, -20, -4.2, 0, -20], 3));
  const beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.y = 0.06; beams.add(beam); }
function gate(z, text, color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x2a3a5a, flatShading: true });
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 0.6), m); p.position.set(sx * (ROAD_W / 2 + 1), 3, 0); g.add(p); }
  const b = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W + 2.6, 1.4), new THREE.MeshBasicMaterial({ map: labelTexture(text, color, "#0b1220", 256, 28), side: THREE.DoubleSide })); b.position.y = 5.6; g.add(b);
  g.position.set(curveAt(z), hillAt(z), -z); g.rotation.y = yawAt(z); scene.add(g); return g;
}
CHECK.forEach((z, i) => gate(z, "CUSTODY CHECKPOINT " + (i + 1), "#4ADE80"));
gate(FINISH, "CRIME LAB: EVIDENCE INTAKE", "#7EC8E3");
(function lab() {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 14), new THREE.MeshLambertMaterial({ color: 0xdfe7f2, flatShading: true })); w.position.y = 5; g.add(w);
  const band = new THREE.Mesh(new THREE.BoxGeometry(30.2, 1.2, 14.2), new THREE.MeshLambertMaterial({ color: 0x7ec8e3 })); band.position.y = 8; g.add(band);
  for (let i = 0; i < 6; i++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2), new THREE.MeshBasicMaterial({ color: 0x14243a })); win.position.set(-12 + i * 4.8, 4.5, 7.05); g.add(win); }
  const z = FINISH + 30; g.position.set(curveAt(z) + 24, hillAt(z), -z); g.rotation.y = yawAt(z); scene.add(g);
})();
const traffic = [];
const tcols = [0xf27a1a, 0xff4d6d, 0x4ade80, 0xffffff, 0x9b7bd6];
for (let i = 0; i < 9; i++) { const c = car(tcols[i % tcols.length]); c.userData = { z: 0, lane: 0, sp: 0 }; scene.add(c); traffic.push(c); }

const ARC = window.TFRArcade;
const STAGE_P = [
  { cars: 6, sp: [22, 32], time: 60, night: false },
  { cars: 9, sp: [26, 36], time: 58, night: false },
  { cars: 9, sp: [30, 40], time: 56, night: true }
];
const DIFF_T = { easy: 1.15, normal: 1, hard: 0.88 };
function stageP() { return STAGE_P[((ARC && ARC.stage) || 1) - 1]; }
const hemi = scene.children.find((o) => o.isHemisphereLight);
function applyStageLook() {
  const n = stageP().night;
  sky.material.color.setHex(n ? 0x30406a : 0xffffff);
  scene.fog.color.setHex(n ? 0x1a2238 : FOG); scene.background && scene.background.setHex(n ? 0x1a2238 : 0xb9824f);
  if (hemi) hemi.intensity = n ? 0.55 : 1.1; sun.intensity = n ? 0.35 : 1.0;
  beams.visible = n;
}
const S = { yawSteer: 0, camInit: false, mode: "title", z: 0, x: 0, speed: 0, time: 75, score: 0, nitro: 0, boosts: 0, nitroMiss: 0, hits: 0, passes: 0, nitroT: 0, crashT: 0, elapsed: 0 };
window.TFRGame = S;

function resetTraffic() {
  const P = stageP();
  traffic.forEach((c, i) => { c.userData.z = 120 + i * 75 + rand(0, 40); c.userData.lane = [-3.6, 0, 3.6][i % 3]; c.userData.sp = rand(P.sp[0], P.sp[1]); c.userData.passed = false; c.userData.off = i >= P.cars; c.visible = !c.userData.off; });
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  Object.assign(S, { mode: "play", z: 0, x: 0, speed: 0, time: Math.round(stageP().time * (DIFF_T[ARC ? ARC.diff() : "normal"] || 1)), score: 0, nitro: 0, boosts: 0, nitroMiss: 0, hits: 0, passes: 0, nitroT: 0, crashT: 0, elapsed: 0, cp: 0 });
  applyStageLook(); shell.banner("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : ""), 1400, "#7EC8E3");
  resetTraffic(); shell.clearPressed();
}
function endGame(done) {
  S.mode = "over";
  const st = A.stats();
  S.score = Math.round(S.z / 10) + S.passes * 50 + (done ? 1000 + Math.round(S.time) * 20 : 0) + st.right * 50;
  const b = saveBest("rally", S.score);
  document.getElementById("end-card").innerHTML = '<h2>' + (done ? "Evidence delivered to the lab" : "Chain-of-custody clock expired") + '</h2>' +
    '<p>Route: <b>' + (S.z / 1000).toFixed(2) + ' km</b> of ' + (FINISH / 1000).toFixed(1) + ' km. Cars passed: ' + S.passes + '</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}

let asking = false;
async function askNitro() {
  if (asking || S.nitro <= 0 || S.mode !== "play") return;
  asking = true;
  const r = await A.ask(stage, { seconds: 12, moment: "Evidence run nitro: answer correctly to fire it", reward: "Nitro engaged. The evidence is moving.", miss: "The nitro does not fire." });
  asking = false;
  if (r.correct) { S.boosts++; S.nitroT = 3.0; shell.banner("Nitro", 800, "#4ADE80"); } else S.nitroMiss++;
  shell.clearPressed();
}

function update(dt) {
  dt = dt || 0.016;
  const t = performance.now() / 1000;
  if (S.mode === "play") {
    S.elapsed += dt; S.time -= dt;
    if (S.time <= 0) { S.time = 0; endGame(false); }
    const steer = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
    const accel = shell.down("ArrowUp", "w", " "), brake = shell.down("ArrowDown", "s");
    if (shell.hit("n", "Shift", "k")) askNitro();
    const maxSp = S.nitroT > 0 ? 78 : 56;
    if (accel || S.speed < 18) S.speed += 16 * dt;
    if (brake) S.speed -= 30 * dt;
    if (S.nitroT > 0) { S.nitroT -= dt; S.speed += 30 * dt; }
    if (S.crashT > 0) { S.crashT -= dt; S.speed = Math.min(S.speed, 16); }
    const off = Math.abs(S.x) > ROAD_W / 2;
    if (off) S.speed -= 14 * dt;
    S.speed = clamp(S.speed - 2 * dt, 0, maxSp);
    S.x += steer * dt * (10 + S.speed * 0.12);
    // road curvature pushes the car outward
    const curv = (curveAt(S.z + 20) - curveAt(S.z)) / 20;
    if (steer === 0) S.x -= S.x * Math.min(1, dt * 0.6); else S.x -= curv * S.speed * dt * 0.08;
    S.x = clamp(S.x, -ROAD_W / 2 - 8, ROAD_W / 2 + 8);
    S.z += S.speed * dt;
    S.nitro = clamp(Math.floor(S.elapsed / 12) - S.boosts - S.nitroMiss, 0, 3);
    // traffic
    for (const c of traffic) {
      const u = c.userData; if (u.off) continue; u.z += u.sp * dt;
      if (u.z < S.z - 20) { u.z = S.z + 260 + rand(0, 120); u.lane = [-3.6, 0, 3.6][(Math.random() * 3) | 0]; u.passed = false; }
      if (!u.passed && u.z < S.z) { u.passed = true; S.passes++; shell.sfx("whoosh"); }
      if (Math.abs(u.z - S.z) < 4.0 && Math.abs(curveAt(u.z) + u.lane - (curveAt(S.z) + S.x)) < 2.0 && S.crashT <= 0) {
        S.crashT = 1.0; S.hits++; S.speed *= 0.35; u.z = S.z + 30; shell.banner("Bump", 600, "#FF4D6D");
        shell.sfx("crash"); shell.shake(0.9); shell.flash("#FF4D6D", 0.4); parts.burst(new THREE.Vector3(curveAt(S.z) + S.x, hillAt(S.z) + 1.2, -S.z - 2), 30, 0xdfe7f2, 6, 8, 0.7);
      }
    }
    if (S.cp < CHECK.length && S.z >= CHECK[S.cp]) { S.cp++; S.time += 20; shell.banner("Custody checkpoint " + S.cp + ": +20 s", 1300, "#4ADE80"); shell.sfx("checkpoint"); parts.burst(new THREE.Vector3(curveAt(S.z) + S.x, hillAt(S.z) + 2, -S.z - 6), 40, 0x4ade80, 7, 6, 1.0); }
    if (S.z >= FINISH) endGame(true);
  } else if (S.mode === "title") { S.z += 12 * dt; S.x = 0; }

  const z0 = Math.floor((S.z - 8) / SEG) * SEG;
  updateStrip(road, z0, 0); updateStrip(groundL, z0, -1); updateStrip(groundR, z0, 1);
  scenery.forEach((o, i) => {
    let zz = o.userData.z;
    if (!zz || zz < S.z - 10 || zz > S.z + NSEG * SEG) zz = S.z + ((i * 37) % (NSEG * SEG));
    o.userData.z = zz;
    o.position.set(curveAt(zz) + o.userData.side * (ROAD_W / 2 + o.userData.off), hillAt(zz), -zz);
  });
  const myX = curveAt(S.z) + S.x, myY = hillAt(S.z);
  me.position.set(myX, myY, -S.z);
  const steerIn = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
  S.yawSteer += ((S.mode === "play" ? -steerIn * 0.22 : 0) - S.yawSteer) * Math.min(1, dt * 8);
  me.rotation.set(0, yawAt(S.z) + S.yawSteer, 0);
  me.rotateZ(-steerIn * 0.05);
  const blink = Math.floor(t * 6) % 2 === 0;
  me.userData.lights[0].visible = blink; me.userData.lights[1].visible = !blink;
  if (S.mode === "play") {
    const off2 = Math.abs(S.x) > ROAD_W / 2;
    if (off2 && S.speed > 8 && Math.random() < 0.7) parts.burst(new THREE.Vector3(myX, myY + 0.3, -S.z + 2.4), 2, 0xc9915c, 2.5, 4, 0.7);
    if (S.nitroT > 0) parts.burst(new THREE.Vector3(myX + rand(-0.5, 0.5), myY + 0.6, -S.z + 2.7), 3, Math.random() < 0.5 ? 0xf27a1a : 0xff4d6d, 2, -1, 0.35, { x: 0, y: 0, z: 6 });
  }
  parts.update(dt);
  me.visible = !(S.crashT > 0 && Math.floor(t * 12) % 2 === 0);
  for (const c of traffic) { const u = c.userData; c.position.set(curveAt(u.z) + u.lane, hillAt(u.z), -u.z); c.rotation.set(0, yawAt(u.z), 0); c.visible = S.mode !== "title"; }
  const cz = S.z - 12;
  const camPos = new THREE.Vector3(curveAt(cz) + S.x * 0.85, hillAt(cz) + 4.8, -cz);
  const look = new THREE.Vector3(curveAt(S.z + 30) + S.x * 0.5, hillAt(S.z + 30) + 1.0, -(S.z + 30));
  if (!S.camInit) { cam.position.copy(camPos); S.camInit = true; }
  smoothCam(cam, camPos, look, dt, 0.0005);
  sky.position.set(cam.position.x, 0, cam.position.z);
  for (const m of mountains) m.position.set(cam.position.x + m.userData.ox, 10, cam.position.z - 380);
  if (S.nitroT > 0) cam.fov = (cam.aspect < 1 ? 72 : 60) + 8; else cam.fov = cam.aspect < 1 ? 72 : 60;
  cam.updateProjectionMatrix();

  const qs = A.stats();
  shell.setHud('<span class="h sky">' + Math.max(0, Math.ceil(S.time)) + ' s</span><span class="h">' + Math.round(S.speed * 2.2) + ' mph</span><span class="h org">' + (S.z / 1000).toFixed(2) + ' / ' + (FINISH / 1000).toFixed(1) + ' km</span><span class="h ' + (S.nitro > 0 ? 'grn' : '') + '">Nitro ' + S.nitro + '</span><span class="h grn">Q ' + qs.right + '/' + qs.asked + '</span>');
}

A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
shell.start(update);
