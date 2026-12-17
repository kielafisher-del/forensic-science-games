/* Evidence Slope 3D: an original N64 style snowboard run. Carve down a mountain crime scene, collect evidence bags,
   dodge trees and rocks, hit ramps for air spins and reach the Mountain Crime Lab before the evidence clock runs out.
   A correct forensic answer powers the Evidence Magnet: nearby bags fly to you and you get a speed boost. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, Particles, labelTexture, skyDome, blobShadow } from "../shared/n64/engine.js";

/* mergeColored is copied from the TD v4 engine (the repo engine at acf9de1 does not export it), so the shared repo engine stays unchanged. */
/* merge several simple meshes into one vertex-colored geometry (one draw call; pair with InstancedMesh for many copies).
   parts: [{ geo, color, pos: [x, y, z], rot: [x, y, z], scale: [x, y, z] }] */
function mergeColored(parts) {
  const P = [], N = [], C = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), nm = new THREE.Matrix3();
  for (const pt of parts) {
    const g = pt.geo.index ? pt.geo.toNonIndexed() : pt.geo.clone();
    e.set(...(pt.rot || [0, 0, 0])); q.setFromEuler(e);
    m.compose(new THREE.Vector3(...(pt.pos || [0, 0, 0])), q, new THREE.Vector3(...(pt.scale || [1, 1, 1])));
    g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
    const pa = g.attributes.position.array, na = g.attributes.normal.array; col.setHex(pt.color);
    for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); }
    for (let i = 0; i < pa.length / 3; i++) C.push(col.r, col.g, col.b);
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  return out;
}


const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic, ARC = window.TFRArcade;
const stage = shell.stage;
const STG = ((ARC && ARC.stage) || 1);
const STAGE_P = [
  { cruise: 17, max: 24, dens: 0.55, goal: 1500, time: 48, night: false },
  { cruise: 19, max: 27, dens: 0.85, goal: 1500, time: 46, night: false },
  { cruise: 21, max: 30, dens: 1.15, goal: 1500, time: 44, night: true }];
const DIFF_T = { easy: 1.2, normal: 1, hard: 0.88 };
function SP() { return STAGE_P[STG - 1]; }
function dkey() { return ARC ? ARC.diff() : "normal"; }
const W = 7.2; /* half width of the run */

/* ---------- world: everything lives in a tilted course group so the run reads as downhill ---------- */
const course = new THREE.Group(); course.rotation.x = -0.12; scene.add(course);
const night = SP().night;
const sky = skyDome(scene, night ? { top: "#050b18", mid: "#1b2c4a", horizon: "#3a5578", bottom: "#d8e6f2", stars: true, clouds: 4 } : { top: "#1d5fa0", mid: "#7EC8E3", horizon: "#e6f4fb", bottom: "#eef6fb" });
scene.fog = new THREE.Fog(night ? 0x1b2c4a : 0xdcecf6, 40, 150);
scene.add(new THREE.HemisphereLight(night ? 0x9fbfe6 : 0xffffff, 0x6a7f99, night ? 0.75 : 0.95));
const sun = new THREE.DirectionalLight(night ? 0xbcd6ff : 0xfff4ea, night ? 0.55 : 0.9); sun.position.set(-6, 14, 8); scene.add(sun);
const rim = new THREE.DirectionalLight(0x7ec8e3, 0.35); rim.position.set(8, 4, -10); scene.add(rim);
const parts = new Particles(scene, 420, 0.14);

const snowTex = canvasTexture(64, 64, (c, w, h) => {
  c.fillStyle = "#eef5fb"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#dbe8f3"; for (let i = 0; i < 60; i++) c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 3, 1);
  c.fillStyle = "#c9dcec"; for (let y = 0; y < h; y += 8) c.fillRect(((y * 7) % w), y, 10, 1);
  dither(c, w, h, 8);
}, [6, 40]);
const groundLen = 260;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 40, groundLen), new THREE.MeshLambertMaterial({ map: snowTex })); ground.rotation.x = -Math.PI / 2; course.add(ground);
/* edge fences: orange evidence-line poles that scroll */
const poleMat = new THREE.MeshLambertMaterial({ color: 0xF27A1A, flatShading: true });
const poleGeo = new THREE.BoxGeometry(0.14, 1.1, 0.14);
const POLE_N = 80, poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, POLE_N); poleMesh.frustumCulled = false; course.add(poleMesh);
const poleZ = []; for (let i = 0; i < 40; i++) for (const sx of [-1, 1]) poleZ.push({ x: sx * (W + 0.6), z: -i * 6 });
const poles = [];
const bankMat = new THREE.MeshLambertMaterial({ color: 0xd6e6f2, flatShading: true });
for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(3, 1.2, groundLen), bankMat); b.position.set(sx * (W + 2.4), 0.3, 0); b.userData.bank = true; course.add(b); poles.push(b); }

/* ---------- object pools: trees, rocks and bags are instanced (one draw call per kind) ---------- */
const treeSnow = new THREE.MeshLambertMaterial({ color: 0xf2f8fc, flatShading: true });
const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const treeGeo = mergeColored([
  { geo: new THREE.CircleGeometry(1.2, 8), color: 0xb9cad9, pos: [0, 0.02, 0], rot: [-Math.PI / 2, 0, 0] },
  { geo: new THREE.CylinderGeometry(0.18, 0.24, 1.2, 5), color: 0x5a3a24, pos: [0, 0.6, 0] },
  { geo: new THREE.ConeGeometry(1.25, 1.5, 6), color: 0x1f5a3a, pos: [0, 1.5, 0] },
  { geo: new THREE.ConeGeometry(0.95, 1.5, 6), color: 0x24653f, pos: [0, 2.35, 0] },
  { geo: new THREE.ConeGeometry(0.65, 1.5, 6), color: 0x2a7046, pos: [0, 3.2, 0] },
  { geo: new THREE.ConeGeometry(0.4, 0.6, 6), color: 0xf2f8fc, pos: [0, 3.6, 0] }]);
const rockGeo = mergeColored([
  { geo: new THREE.DodecahedronGeometry(0.75, 0), color: 0x5d6a78, pos: [0, 0.4, 0], scale: [1.2, 0.8, 1] },
  { geo: new THREE.DodecahedronGeometry(0.42, 0), color: 0xf2f8fc, pos: [0.1, 0.85, 0], scale: [1.3, 0.45, 1] }]);
const bagTex = labelTexture("EVIDENCE", "#F27A1A", "#0b1220", 64, 32);
const bagMat = new THREE.MeshLambertMaterial({ map: bagTex, emissive: 0x552200, flatShading: true });
const bagGlowMat = new THREE.MeshBasicMaterial({ color: 0x7EC8E3, transparent: true, opacity: 0.35, depthWrite: false });
const ringGeo = new THREE.RingGeometry(0.5, 0.62, 12); ringGeo.rotateX(-Math.PI / 2);
const INST = {
  tree: new THREE.InstancedMesh(treeGeo, vcMat, 80),
  rock: new THREE.InstancedMesh(rockGeo, vcMat, 24),
  bag: new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.8, 0.12), bagMat, 30),
  ring: new THREE.InstancedMesh(ringGeo, bagGlowMat, 30) };
for (const k in INST) { INST[k].count = 0; INST[k].frustumCulled = false; course.add(INST[k]); }
const rampMat = new THREE.MeshLambertMaterial({ color: 0x7EC8E3, flatShading: true });
function makeRamp() {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(3, 0); sh.lineTo(3, 0.9); sh.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); geo.translate(-1.5, 0, -1.3); geo.rotateY(Math.PI / 2);
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, rampMat)); return g;
}
const gateMatA = new THREE.MeshLambertMaterial({ color: 0x7EC8E3 }), gateMatB = new THREE.MeshLambertMaterial({ color: 0xF27A1A });
function makeGate() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4, 0.25), sx < 0 ? gateMatA : gateMatB); p.position.set(sx * W, 2, 0); g.add(p); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 0.9), new THREE.MeshBasicMaterial({ map: labelTexture("CHECKPOINT  +12 s", "#0b1220", "#4ADE80", 256, 32), side: THREE.DoubleSide })); ban.position.y = 3.6; g.add(ban);
  g.visible = false; course.add(g); return g;
}
const rampPool = [makeRamp(), makeRamp(), makeRamp(), makeRamp()]; rampPool.forEach((g) => { g.visible = false; g.userData.on = false; course.add(g); });
const P = { gate: [makeGate()] };
const CAP = { tree: 80, rock: 24, bag: 30, ramp: 4 };
const used = { tree: 0, rock: 0, bag: 0, ramp: 0 };
function take(type) {
  if (used[type] >= CAP[type]) return null;
  const o = { type, x: 0, z: 0, s: 1, on: true, deco: false, hit: false, g: null };
  if (type === "ramp") { const g = rampPool.find((r) => !r.userData.on); if (!g) return null; g.userData.on = true; g.visible = true; o.g = g; }
  used[type]++; return o;
}
function free(o) { if (!o.on) return; o.on = false; used[o.type]--; if (o.g) { o.g.userData.on = false; o.g.visible = false; } }
const iM = new THREE.Matrix4(), iQ = new THREE.Quaternion(), iP = new THREE.Vector3(), iS = new THREE.Vector3(), yAx = new THREE.Vector3(0, 1, 0);
let bagSpin = 0;
function syncInstances() {
  const n = { tree: 0, rock: 0, bag: 0 };
  for (const o of live) {
    if (!o.on) continue;
    if (o.type === "ramp") { o.g.position.set(o.x, 0, o.z); continue; }
    if (o.type === "bag") {
      iQ.setFromAxisAngle(yAx, bagSpin); iP.set(o.x, 1.0, o.z); iS.set(1, 1, 1); iM.compose(iP, iQ, iS); INST.bag.setMatrixAt(n.bag, iM);
      iQ.identity(); iP.set(o.x, 0.05, o.z); iM.compose(iP, iQ, iS); INST.ring.setMatrixAt(n.bag, iM); n.bag++;
      continue;
    }
    iQ.setFromAxisAngle(yAx, o.rot || 0); iP.set(o.x, 0, o.z); iS.setScalar(o.s); iM.compose(iP, iQ, iS); INST[o.type].setMatrixAt(n[o.type]++, iM);
  }
  INST.tree.count = n.tree; INST.rock.count = n.rock; INST.bag.count = n.bag; INST.ring.count = n.bag;
  for (const k in INST) INST[k].instanceMatrix.needsUpdate = true;
}

/* Mountain Crime Lab at the finish */
const lab = new THREE.Group(); course.add(lab);
{ const body = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 5), new THREE.MeshLambertMaterial({ color: 0x2a3a52, flatShading: true })); body.position.y = 2.5; lab.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 2.6, 4), treeSnow); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.45); roof.position.y = 6.2; lab.add(roof);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.2), new THREE.MeshBasicMaterial({ map: labelTexture("MOUNTAIN CRIME LAB", "#0b1220", "#7EC8E3", 512, 48) })); sg.position.set(0, 4.2, 2.55); lab.add(sg);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), new THREE.MeshBasicMaterial({ color: 0xF27A1A })); door.position.set(0, 1.4, 2.53); lab.add(door);
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 0.2), new THREE.MeshBasicMaterial({ color: 0x4ADE80 })); fin.rotation.x = -Math.PI / 2; fin.position.set(0, 0.03, 9); lab.add(fin); }

/* rider */
const me = new THREE.Group(); course.add(me);
const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 1.7), new THREE.MeshLambertMaterial({ color: 0xF27A1A, flatShading: true })); board.position.y = 0.06; me.add(board);
const body = new THREE.Group(); me.add(body);
const jacket = new THREE.MeshLambertMaterial({ color: 0x7EC8E3, flatShading: true }), pants = new THREE.MeshLambertMaterial({ color: 0x24324a, flatShading: true });
const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.7, 0.3), pants); legs.position.y = 0.45; body.add(legs);
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.34), jacket); torso.position.y = 1.08; body.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshLambertMaterial({ color: 0xc68a5e, flatShading: true })); head.position.y = 1.58; body.add(head);
const helm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xFF4D6D, flatShading: true })); helm.position.y = 1.6; body.add(helm);
const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0x4ADE80 })); goggles.position.set(0, 1.6, -0.19); body.add(goggles);
const arms = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.14), jacket); arms.position.y = 1.15; body.add(arms);
const meShadow = blobShadow(0.7, 0.35); course.add(meShadow);
const magRing = new THREE.Mesh(new THREE.RingGeometry(3.9, 4.3, 32), new THREE.MeshBasicMaterial({ color: 0x4ADE80, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); magRing.rotation.x = -Math.PI / 2; magRing.visible = false; course.add(magRing);

/* snowfall (stage 3) */
let snow = null;
if (night || STG === 3) {
  const n = 500, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = rand(-25, 25); pos[i * 3 + 1] = rand(0, 18); pos[i * 3 + 2] = rand(-60, 10); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  snow = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.85 })); snow.frustumCulled = false; scene.add(snow);
}

/* ---------- state ---------- */
const S = { mode: "title", x: 0, z: 0, y: 0, vy: 0, vx: 0, speed: 0, time: 0, score: 0, bags: 0, crashes: 0, tricks: 0, spin: 0, air: false, inv: 0, magnet: 0, labT: 0, nextSeg: 0, nextGate: 375, finished: false, dist: 0, combo: 0 };
window.TFRGame = S;
const live = []; Object.defineProperty(S, "dbg", { enumerable: false, value: { live } }); /* read-only hook for automated tests */
function clearCourse() { for (const o of live) free(o); live.length = 0; }
function place(type, x, z) { const o = take(type); if (!o) return null; o.x = x; o.z = z; o.rot = Math.random() * 6.28; live.push(o); return o; }
/* one 20 m segment of course: edge trees, obstacles, bag lines, ramps */
function spawnSeg(i) {
  const z0 = -i * 20; if (i < 2) return;
  if (-z0 > SP().goal - 30) return;
  for (let k = 0; k < 2; k++) for (const sx of [-1, 1]) { const t = place("tree", sx * rand(W + 3.5, W + 12), z0 - rand(0, 20)); if (t) { t.deco = true; t.s = rand(0.8, 1.4); } }
  const lanes = [-5, -2.5, 0, 2.5, 5];
  const bagLane = lanes[(Math.random() * 5) | 0];
  const hasBags = i % 2 === 0;
  if (hasBags) for (let b = 0; b < 3; b++) place("bag", bagLane + (b - 1) * rand(-0.5, 0.5), z0 - 4 - b * 4);
  const nObs = Math.floor(SP().dens * (dkey() === "hard" ? 1.25 : dkey() === "easy" ? 0.75 : 1) + Math.random());
  for (let k = 0; k < nObs + 1; k++) {
    let lx = lanes[(Math.random() * 5) | 0]; if (hasBags && Math.abs(lx - bagLane) < 2) continue;
    const t = place(Math.random() < 0.55 ? "tree" : "rock", lx + rand(-0.6, 0.6), z0 - rand(2, 18)); if (t) { t.deco = false; t.s = t.type === "tree" ? rand(0.85, 1.1) : rand(0.9, 1.3); }
  }
  if (i % 7 === 3) { const rx = hasBags ? bagLane : lanes[(Math.random() * 5) | 0]; place("ramp", rx, z0 - 1); if (!hasBags) { place("bag", rx, z0 - 9); place("bag", rx, z0 - 11.5); } }
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  if (A.resetStats) A.resetStats();
  clearCourse();
  Object.assign(S, { mode: "play", x: 0, z: 0, y: 0, vy: 0, vx: 0, speed: SP().cruise * 0.6, time: Math.round(SP().time * (DIFF_T[dkey()] || 1)), score: 0, bags: 0, crashes: 0, tricks: 0, spin: 0, air: false, inv: 0, magnet: 0, labT: 0, nextSeg: 0, nextGate: 375, finished: false, dist: 0, combo: 0 });
  lab.position.set(0, 0, -SP().goal - 12);
  for (let i = 0; i < 9; i++) spawnSeg(S.nextSeg++);
  shell.clearPressed();
  shell.banner("Stage " + STG + ": " + (ARC ? ARC.stageName() : ""), 1400, "#7EC8E3");
}
function endGame(finished) {
  S.mode = "over"; magRing.visible = false;
  const st = A.stats();
  let bonus = 0; if (finished) bonus = 500 + Math.max(0, Math.round(S.time)) * 20;
  S.score += bonus + st.right * 50;
  const b = saveBest("slope", S.score);
  document.getElementById("end-card").innerHTML = '<h2>' + (finished ? "Evidence delivered to the Mountain Crime Lab" : "Evidence clock expired") + '</h2>' +
    '<p>Bags collected: <b>' + S.bags + '</b>. Tricks: ' + S.tricks + '. Crashes: ' + S.crashes + '. Distance: ' + Math.round(S.dist) + ' m of ' + SP().goal + ' m</p>' +
    (finished ? '<p>Finish bonus: <b>+' + bonus + '</b> (500 + 20 per second left)</p>' : '') +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
  shell.sfx(finished ? "win" : "lose");
}
let asking = false;
async function askLab() {
  if (asking || S.mode !== "play" || S.labT > 0) return;
  asking = true;
  const r = await A.ask(stage, { seconds: 12, moment: "Evidence Magnet: answer correctly to power the magnet", reward: "Evidence Magnet for 8 seconds plus a speed boost.", miss: "Magnet stays off this time." });
  asking = false; S.labT = 10; shell.clearPressed();
  if (r.correct) { S.magnet = 8; S.speed = Math.min(SP().max + 4, S.speed + 6); shell.banner("Evidence Magnet on", 900, "#4ADE80"); }
}
function crash(o) {
  S.crashes++; S.combo = 0; S.speed *= 0.3; S.inv = 1.3; S.vx = (S.x > o.x ? 1 : -1) * 6;
  shell.banner(o.type === "tree" ? "Hit a tree" : "Hit a rock", 700, "#FF4D6D");
  shell.sfx("crash"); shell.shake(0.6); shell.flash("#FF4D6D", 0.25);
  parts.burst(course.localToWorld(new THREE.Vector3(S.x, 1, S.z)), 30, 0xffffff, 4, 6, 0.8);
}
function grab(o) {
  free(o); o.hit = true; S.bags++; S.combo++;
  const pts = 20 + Math.min(S.combo - 1, 6) * 5; S.score += pts;
  shell.sfx(S.combo >= 5 && S.combo % 5 === 0 ? "streak" : "ding");
  if (S.combo % 5 === 0) shell.banner("Evidence chain x" + S.combo, 700, "#4ADE80");
  parts.burst(course.localToWorld(new THREE.Vector3(o.x, 1, o.z)), 14, 0xf27a1a, 2.5, 3, 0.6);
}
const tmpV = new THREE.Vector3(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function land() {
  const turns = Math.abs(S.spin) / (Math.PI * 2), whole = Math.round(turns), off = Math.abs(turns - whole);
  if (whole >= 1 && off < 0.14) { const pts = whole * 150; S.score += pts; S.tricks++; shell.banner((whole * 360) + " spin +" + pts, 800, "#4ADE80"); shell.sfx("score"); }
  else if (turns > 0.3 && off >= 0.14) { S.speed *= 0.5; S.combo = 0; shell.banner("Sketchy landing", 600, "#FF4D6D"); shell.shake(0.3); }
  else shell.sfx("bounce");
  S.spin = 0; body.rotation.y = 0;
  parts.burst(course.localToWorld(tmpV.set(S.x, 0.2, S.z)), 16, 0xffffff, 2.5, 2, 0.5);
}
function update(dt, t) {
  parts.update(dt);
  dt = Math.min(dt, 0.05);
  if (S.mode !== "play") {
    S.z -= dt * 8; S.x = Math.sin(t * 0.7) * 3; me.position.set(S.x, 0, S.z); me.rotation.y = -Math.cos(t * 0.7) * 0.4; body.rotation.z = Math.cos(t * 0.7) * 0.3;
    if (-S.z > SP().goal - 200) { clearCourse(); S.z = 0; S.nextSeg = 0; for (let i = 0; i < 9; i++) spawnSeg(S.nextSeg++); }
    if (-S.z > S.nextSeg * 20 - 160) spawnSeg(S.nextSeg++);
    recycle();
    follow(dt, 0.04);
    shell.setHud('<span class="h sky">Evidence Slope</span>');
    return;
  }
  S.time -= dt; S.inv = Math.max(0, S.inv - dt); S.magnet = Math.max(0, S.magnet - dt); S.labT = Math.max(0, S.labT - dt);
  if (shell.hit("q", "e", "n")) askLab();
  const sp = SP();
  const steer = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
  const tuck = shell.down("ArrowUp", "w"), brake = shell.down("ArrowDown", "s");
  if (!S.air) {
    const target = tuck ? sp.max : brake ? sp.cruise * 0.45 : sp.cruise;
    S.speed += (target - S.speed) * Math.min(1, dt * (S.speed < target ? 0.9 : 1.6));
    S.vx += (steer * 9 - S.vx) * Math.min(1, dt * 7);
    if (shell.hit(" ", "j", "Enter")) { S.air = true; S.vy = 6.2; shell.sfx("jump"); }
  } else {
    S.vx += (steer * 4 - S.vx) * Math.min(1, dt * 2);
    S.spin += steer * dt * 9.5;
    body.rotation.y = S.spin;
  }
  S.x = clamp(S.x + S.vx * dt, -W + 0.5, W - 0.5);
  S.z -= S.speed * dt; S.dist = -S.z;
  if (S.air) { S.vy -= 16 * dt; S.y += S.vy * dt; if (S.y <= 0) { S.y = 0; S.vy = 0; S.air = false; land(); } }
  /* collisions */
  for (const o of live) {
    if (!o.on || o.deco) continue;
    const dz = o.z - S.z, dx = o.x - S.x;
    if (Math.abs(dz) > 8) continue;
    const ty = o.type;
    if (ty === "bag") {
      if (S.magnet > 0 && Math.abs(dz) < 6 && Math.hypot(dx, dz) < 4.5) { o.x -= dx * Math.min(1, dt * 8); o.z -= dz * Math.min(1, dt * 8); }
      if (Math.hypot(dx, dz) < 1.0 && S.y < 1.8) grab(o);
    } else if (ty === "ramp") {
      if (!S.air && Math.abs(dx) < 1.4 && dz > -1.6 && dz < 1.6) { S.air = true; S.vy = 9.5 + S.speed * 0.08; shell.sfx("whoosh"); }
    } else if (S.inv <= 0 && S.y < 1.2) {
      const r = ty === "tree" ? 0.75 * o.s : 0.85 * o.s;
      if (Math.hypot(dx, dz) < r + 0.3) crash(o);
    }
  }
  /* checkpoints */
  if (-S.z >= S.nextGate && S.nextGate < sp.goal) { S.time += 12; S.score += 50; shell.banner("Checkpoint +12 s", 900, "#4ADE80"); shell.sfx("checkpoint"); S.nextGate += 375; }
  while (-S.z > S.nextSeg * 20 - 160) spawnSeg(S.nextSeg++);
  if (S.nextGate < sp.goal) { const gate = P.gate[0]; gate.visible = true; gate.position.set(0, 0, -S.nextGate); } else P.gate[0].visible = false;
  recycle();
  if (-S.z >= sp.goal) { S.finished = true; endGame(true); return; }
  if (S.time <= 0) { endGame(false); return; }
  /* rider pose */
  me.position.set(S.x, S.y, S.z);
  me.rotation.y = -S.vx * 0.05;
  body.rotation.z = S.air ? 0 : -S.vx * 0.045;
  body.position.y = tuck && !S.air ? -0.18 : 0; body.scale.y = tuck && !S.air ? 0.88 : 1;
  me.visible = S.inv <= 0 || Math.floor(t * 14) % 2 === 0;
  meShadow.position.set(S.x, 0.03, S.z); meShadow.scale.setScalar(clamp(1 - S.y * 0.12, 0.3, 1));
  magRing.visible = S.magnet > 0; magRing.position.set(S.x, 0.05, S.z); magRing.rotation.z = t * 2;
  if (!S.air && S.speed > 10 && Math.random() < dt * 30) parts.burst(course.localToWorld(tmpV.set(S.x + rand(-0.3, 0.3), 0.1, S.z + 0.9)), 1, 0xffffff, 1.2, 1, 0.4);
  follow(dt, 0.001);
  shell.setHud('<span class="h sky">' + Math.max(0, Math.ceil(S.time)) + ' s</span><span class="h org">Bags ' + S.bags + '</span><span class="h">' + Math.round(S.dist) + ' / ' + sp.goal + ' m</span><span class="h">Score ' + S.score + '</span><span class="h ' + (S.magnet > 0 ? "grn" : "") + '">' + (S.magnet > 0 ? "Magnet " + Math.ceil(S.magnet) : S.labT > 0 ? "Lab " + Math.ceil(S.labT) + " s" : "Lab ready") + '</span>');
}
function recycle() {
  for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; if (!o.on || o.z > S.z + 14) { free(o); live.splice(i, 1); } }
  bagSpin += 0.05;
  ground.position.z = S.z - groundLen / 2 + 30; snowTex.offset.y = (-ground.position.z / groundLen) * 40 % 1;
  for (const p of poles) p.position.z = ground.position.z;
  poleZ.forEach((p, k) => { if (p.z > S.z + 10) p.z -= 240; iQ.identity(); iP.set(p.x, 0.55, p.z); iS.set(1, 1, 1); iM.compose(iP, iQ, iS); poleMesh.setMatrixAt(k, iM); }); poleMesh.instanceMatrix.needsUpdate = true;
  syncInstances();
  if (snow) { const a = snow.geometry.attributes.position; const arr = a.array; for (let i = 0; i < arr.length; i += 3) { arr[i + 1] -= 0.06; if (arr[i + 1] < 0) arr[i + 1] = 18; } a.needsUpdate = true; course.localToWorld(snow.position.set(S.x, 0, S.z)); }
}
function follow(dt, k) {
  camPos.set(S.x * 0.7, 3.4 + S.y * 0.45, S.z + 7.5); course.localToWorld(camPos);
  camLook.set(S.x * 0.85, 1.0 + S.y * 0.5, S.z - 9); course.localToWorld(camLook);
  cam.position.lerp(camPos, 1 - Math.pow(k, dt)); cam.lookAt(camLook);
  sky.position.copy(cam.position);
}
A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
for (let i = 0; i < 9; i++) spawnSeg(S.nextSeg++);
follow(1, 0.001);
shell.start(update);
