/* Print Pinball 3D: an original N64 style pinball table built around a giant fingerprint. Hit the four minutiae targets
   (ridge ending, bifurcation, island, delta) to match the print, bump the evidence bumpers and keep the ball alive.
   A correct forensic answer powers Lab Assist: a ball saver and double scoring for 12 seconds. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, Particles, labelTexture } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic, ARC = window.TFRArcade;
const stage = shell.stage;
const STG = (ARC && ARC.stage) || 1;
const STAGE_P = [{ g: 11, bump: 9, flipL: 1.9, mover: false }, { g: 13, bump: 10.5, flipL: 1.85, mover: false }, { g: 14.5, bump: 11.5, flipL: 1.75, mover: true }];
const SP = STAGE_P[STG - 1];
function dkey() { return ARC ? ARC.diff() : "normal"; }
const DG = { easy: 0.85, normal: 1, hard: 1.15 };

scene.background = new THREE.Color(0x070d18);
scene.fog = new THREE.Fog(0x070d18, 24, 60);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a1020, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 0.8); key.position.set(-4, 16, 10); scene.add(key);
const pA = new THREE.PointLight(0x7ec8e3, 1.2, 22); pA.position.set(-3, 3, -4); scene.add(pA);
const pB = new THREE.PointLight(0xf27a1a, 1.0, 22); pB.position.set(3, 3, 2); scene.add(pB);
const parts = new Particles(scene, 300, 0.12);

/* ---------- table ---------- */
const TW = 5, TL = 9.5;
const tableTex = canvasTexture(128, 224, (c, w, h) => {
  c.fillStyle = "#0c1626"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#1f4f6e"; c.lineWidth = 2;
  for (let r = 6; r < 120; r += 6) { c.beginPath(); c.ellipse(w / 2, h * 0.42, r * 0.8, r * 1.15, 0, Math.PI * 0.05, Math.PI * 1.95); c.stroke(); }
  c.strokeStyle = "#2b6f93"; for (let r = 4; r < 40; r += 6) { c.beginPath(); c.arc(w / 2, h * 0.42, r, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = "#F27A1A"; c.font = "bold 11px monospace"; c.textAlign = "center"; c.fillText("PRINT PINBALL", w / 2, h - 30);
  c.fillStyle = "#7EC8E3"; c.fillText("MATCH THE PRINT", w / 2, h - 16);
  dither(c, w, h, 10);
});
const table = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2, TL * 2), new THREE.MeshLambertMaterial({ map: tableTex })); table.rotation.x = -Math.PI / 2; scene.add(table);
const cab = new THREE.Mesh(new THREE.BoxGeometry(TW * 2 + 1.4, 1.2, TL * 2 + 1.4), new THREE.MeshLambertMaterial({ color: 0x1a2740, flatShading: true })); cab.position.y = -0.62; scene.add(cab);
const backbox = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2 + 1.4, 4), new THREE.MeshBasicMaterial({ map: labelTexture("PRINT PINBALL  CRIME LAB", "#0b1220", "#7EC8E3", 512, 64) })); backbox.position.set(0, 2.2, -TL - 0.7); scene.add(backbox);

/* walls as segments [ax, az, bx, bz, bounce] */
const SEG = [];
const wallMat = new THREE.MeshLambertMaterial({ color: 0x7EC8E3, flatShading: true });
const slingMat = new THREE.MeshLambertMaterial({ color: 0xFF4D6D, flatShading: true, emissive: 0x330000 });
function seg(ax, az, bx, bz, e, mat) {
  SEG.push({ ax, az, bx, bz, e: e || 0.55 });
  const len = Math.hypot(bx - ax, bz - az), m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, 0.16), mat || wallMat);
  m.position.set((ax + bx) / 2, 0.25, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax); scene.add(m); return m;
}
seg(-TW, TL, -TW, -TL + 2); seg(TW, TL, TW, -TL + 2);
/* top arch */
for (let i = 0; i < 8; i++) { const a0 = Math.PI + i / 8 * Math.PI, a1 = Math.PI + (i + 1) / 8 * Math.PI; seg(Math.cos(a0) * TW, -TL + 2 + Math.sin(a0) * 2, Math.cos(a1) * TW, -TL + 2 + Math.sin(a1) * 2); }
/* plunger lane wall */
seg(TW - 0.8, TL, TW - 0.8, -TL + 4.2);
/* lower guides into the flippers */
seg(-TW, 5.2, -2.45, 7.25); seg(TW - 0.8, 5.2, 2.45, 7.25);
/* slingshots (bouncy) */
const slings = [seg(-3.2, 4.0, -2.2, 6.0, 1.25, slingMat), seg(3.2, 4.0, 2.2, 6.0, 1.25, slingMat)];

/* bumpers */
const bumpers = [];
const bumpMat = new THREE.MeshLambertMaterial({ color: 0xF27A1A, emissive: 0x401800, flatShading: true });
const capMat = new THREE.MeshBasicMaterial({ map: labelTexture("100", "#FF4D6D", "#ffffff", 64, 64) });
[[-1.7, -3.2], [1.7, -3.2], [0, -5.3]].forEach(([x, z]) => {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.6, 12), bumpMat); body.position.y = 0.3; g.add(body);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 12), [new THREE.MeshLambertMaterial({ color: 0xffffff }), capMat, capMat]); cap.position.y = 0.64; g.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 4, 16), new THREE.MeshBasicMaterial({ color: 0x4ADE80 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  scene.add(g); bumpers.push({ x, z, r: 0.78, g, lit: 0 });
});
/* minutiae targets */
const MIN = ["RIDGE END", "BIFURCATION", "ISLAND", "DELTA"];
const targets = MIN.map((name, i) => {
  const x = -2.7 + i * 1.8, z = -7.2;
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.2), [0, 1, 2, 3, 4, 5].map((k) => k === 4 ? new THREE.MeshBasicMaterial({ map: labelTexture(name, "#0b1220", "#7EC8E3", 128, 40) }) : new THREE.MeshLambertMaterial({ color: 0x7EC8E3 })));
  m.position.set(x, 0.3, z); scene.add(m);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshBasicMaterial({ color: 0x24324a })); lamp.rotation.x = -Math.PI / 2; lamp.position.set(x, 0.02, z + 1.0); scene.add(lamp);
  return { x, z, w: 0.55, d: 0.1, up: true, m, lamp, name };
});
/* moving evidence target (stage 3) */
const mover = { x: 0, z: -1.2, r: 0.45, on: SP.mover, m: null };
if (mover.on) { mover.m = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshLambertMaterial({ color: 0x4ADE80, emissive: 0x0a3a1a, flatShading: true })); mover.m.position.y = 0.45; scene.add(mover.m); }

/* flippers */
const flipMat = new THREE.MeshLambertMaterial({ color: 0xF27A1A, flatShading: true });
function makeFlipper(px, pz, side) {
  const L = SP.flipL, g = new THREE.Group(); g.position.set(px, 0.2, pz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.32, 0.3), flipMat); m.position.x = L / 2; g.add(m);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 8), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(hub);
  scene.add(g);
  const rest = side < 0 ? 0.5 : Math.PI - 0.5, act = side < 0 ? -0.45 : Math.PI + 0.45;
  return { px, pz, L, side, a: rest, rest, act, w: 0, g };
}
const flippers = [makeFlipper(-2.45, 7.3, -1), makeFlipper(2.45, 7.3, 1)];

/* ball */
const BR = 0.28;
const ball = new THREE.Mesh(new THREE.SphereGeometry(BR, 12, 10), new THREE.MeshLambertMaterial({ color: 0xe8eef6, emissive: 0x223344, flatShading: true })); scene.add(ball);
const plunger = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.9), new THREE.MeshLambertMaterial({ color: 0xFF4D6D })); plunger.position.set(TW - 0.4, 0.2, TL - 0.6); scene.add(plunger);
const saverLamp = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), new THREE.MeshBasicMaterial({ color: 0x24324a })); saverLamp.rotation.x = -Math.PI / 2; saverLamp.position.set(0, 0.02, 8.6); scene.add(saverLamp);

/* ---------- state ---------- */
const S = { mode: "title", balls: 3, score: 0, mult: 1, matches: 0, assist: 0, labT: 0, inLane: true, charge: 0, x: TW - 0.4, z: TL - 1.4, vx: 0, vz: 0, bumps: 0, hits: 0, drains: 0 };
window.TFRGame = S;
function resetBall() { S.inLane = true; S.x = TW - 0.4; S.z = TL - 1.4; S.vx = 0; S.vz = 0; S.charge = 0; }
function resetTargets() { targets.forEach((t) => { t.up = true; t.m.visible = true; t.lamp.material.color.setHex(0x24324a); }); }
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  Object.assign(S, { mode: "play", balls: dkey() === "easy" ? 4 : 3, score: 0, mult: 1, matches: 0, assist: 0, labT: 0, bumps: 0, hits: 0, drains: 0 });
  resetTargets(); resetBall(); shell.clearPressed();
  shell.banner("Stage " + STG + ": " + (ARC ? ARC.stageName() : "") + "  Space to launch", 1600, "#7EC8E3");
}
function endGame() {
  S.mode = "over";
  const st = A.stats(); S.score += st.right * 50;
  const b = saveBest("pinball", S.score);
  document.getElementById("end-card").innerHTML = '<h2>Last ball drained</h2>' +
    '<p>Prints matched: <b>' + S.matches + '</b>. Minutiae hit: ' + S.hits + '. Bumper hits: ' + S.bumps + '</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
  shell.sfx("lose");
}
function add(p, label, color) { const v = p * S.mult * (S.assist > 0 ? 2 : 1); S.score += v; if (label) shell.banner(label + " +" + v, 700, color || "#4ADE80"); return v; }
let asking = false;
async function askLab() {
  if (asking || S.mode !== "play" || S.labT > 0) return;
  asking = true;
  const r = await A.ask(stage, { seconds: 12, moment: "Lab Assist: answer correctly for a ball saver and double scoring", reward: "Lab Assist for 12 seconds: ball saver plus double points.", miss: "No assist this time." });
  asking = false; S.labT = 15; shell.clearPressed();
  if (r.correct) { S.assist = 12; shell.banner("Lab Assist on", 900, "#4ADE80"); }
}
function collideSeg(ax, az, bx, bz, e, rad, svx, svz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = ((S.x - ax) * dx + (S.z - az) * dz) / l2; t = clamp(t, 0, 1);
  const px = ax + dx * t, pz = az + dz * t, ox = S.x - px, oz = S.z - pz, d = Math.hypot(ox, oz);
  if (d >= rad || d < 1e-6) return false;
  const nx = ox / d, nz = oz / d; S.x = px + nx * rad; S.z = pz + nz * rad;
  const rvx = S.vx - (svx || 0), rvz = S.vz - (svz || 0), vn = rvx * nx + rvz * nz;
  if (vn < 0) { S.vx -= (1 + e) * vn * nx; S.vz -= (1 + e) * vn * nz; }
  return vn < -1.5 ? -vn : false;
}
function physics(h) {
  S.vz += SP.g * (DG[dkey()] || 1) * h;
  S.x += S.vx * h; S.z += S.vz * h;
  const sp = Math.hypot(S.vx, S.vz); if (sp > 26) { S.vx *= 26 / sp; S.vz *= 26 / sp; }
  for (const sg of SEG) { const hit = collideSeg(sg.ax, sg.az, sg.bx, sg.bz, sg.e, BR + 0.08); if (hit && sg.e > 1) { add(10); shell.sfx("bounce"); } }
  for (const f of flippers) {
    const tx = f.px + Math.cos(f.a) * f.L, tz = f.pz + Math.sin(f.a) * f.L;
    const dx = tx - f.px, dz = tz - f.pz, l2 = dx * dx + dz * dz; let t = clamp(((S.x - f.px) * dx + (S.z - f.pz) * dz) / l2, 0, 1);
    const rx = dx * t, rz = dz * t;
    collideSeg(f.px, f.pz, tx, tz, 0.35, BR + 0.16, -f.w * rz, f.w * rx);
  }
  for (const b of bumpers) {
    const dx = S.x - b.x, dz = S.z - b.z, d = Math.hypot(dx, dz);
    if (d < b.r + BR) { const nx = dx / d, nz = dz / d; S.x = b.x + nx * (b.r + BR); S.z = b.z + nz * (b.r + BR); S.vx = nx * SP.bump; S.vz = nz * SP.bump; b.lit = 0.25; S.bumps++; add(100); shell.sfx("hit"); }
  }
  if (mover.on) { const dx = S.x - mover.x, dz = S.z - mover.z, d = Math.hypot(dx, dz); if (d < mover.r + BR) { const nx = dx / d, nz = dz / d; S.x = mover.x + nx * (mover.r + BR); S.z = mover.z + nz * (mover.r + BR); const vn = S.vx * nx + S.vz * nz; if (vn < 0) { S.vx -= 1.8 * vn * nx; S.vz -= 1.8 * vn * nz; } add(500, "Trace evidence", "#4ADE80"); shell.sfx("ding"); mover.z = -1.2 + rand(-0.5, 0.5); } }
  for (const t of targets) {
    if (!t.up) continue;
    if (Math.abs(S.x - t.x) < t.w + BR && Math.abs(S.z - t.z) < t.d + BR + 0.05) {
      t.up = false; t.m.visible = false; t.lamp.material.color.setHex(0x4ADE80); S.hits++; S.vz = Math.abs(S.vz) * 0.7 + 1;
      add(250, t.name, "#7EC8E3"); shell.sfx("ding"); parts.burst(new THREE.Vector3(t.x, 0.5, t.z), 18, 0x7ec8e3, 3, 3, 0.6);
      if (targets.every((q) => !q.up)) { S.matches++; add(1000, "Print matched", "#4ADE80"); S.mult = Math.min(5, S.mult + 1); shell.sfx("streak"); shell.flash("#4ADE80", 0.22); setTimeout(resetTargets, 900); }
    }
  }
}
function update(dt, t) {
  parts.update(dt);
  dt = Math.min(dt, 0.04);
  const L = shell.down("ArrowLeft", "a", "z"), R = shell.down("ArrowRight", "d", "m", "/");
  for (const f of flippers) {
    const on = S.mode === "play" && (f.side < 0 ? L : R), target = on ? f.act : f.rest, prev = f.a;
    const spd = on ? 22 : 12; const d = target - f.a; f.a += clamp(d, -spd * dt, spd * dt);
    f.w = (f.a - prev) / Math.max(dt, 1e-4); f.g.rotation.y = -f.a;
  }
  bumpers.forEach((b) => { b.lit = Math.max(0, b.lit - dt); b.g.scale.setScalar(1 + b.lit * 0.6); });
  if (mover.on) { mover.x = Math.sin(t * 1.4) * 3.2; mover.m.position.set(mover.x, 0.45, mover.z); mover.m.rotation.y = t * 3; }
  slings.forEach((m) => { m.material.emissive.setHex(0x330000); });
  if (S.mode !== "play") {
    cam.position.set(Math.sin(t * 0.3) * 2, 13, 15); cam.lookAt(0, 0, -1);
    ball.position.set(Math.sin(t) * 2.5, BR, Math.cos(t * 0.7) * 4);
    shell.setHud('<span class="h sky">Print Pinball</span>');
    return;
  }
  S.assist = Math.max(0, S.assist - dt); S.labT = Math.max(0, S.labT - dt);
  if (shell.hit("q", "e", "n")) askLab();
  if (S.inLane) {
    if (shell.down(" ", "ArrowDown", "Enter", "j")) { S.charge = Math.min(1, S.charge + dt * 1.6); plunger.position.z = TL - 0.6 + S.charge * 0.5; }
    else if (S.charge > 0) { S.vz = -(21 + S.charge * 7) * Math.sqrt(SP.g * (DG[dkey()] || 1) / 11); S.vx = 0; S.inLane = false; S.charge = 0; plunger.position.z = TL - 0.6; shell.sfx("whoosh"); }
  } else {
    const steps = 10, h = dt / steps;
    for (let i = 0; i < steps; i++) physics(h);
    /* a weak launch that rolls back down the plunger lane goes back on the plunger (no ball lost) */
    if (S.x > TW - 0.8 && S.z > TL - 1.4 && S.vz > 0) { resetBall(); shell.banner("Pull back further", 700, "#F27A1A"); }
    if (S.z > TL + 0.6) {
      if (S.assist > 0) { shell.banner("Ball saved", 900, "#4ADE80"); shell.sfx("checkpoint"); resetBall(); }
      else { S.balls--; S.drains++; S.mult = 1; shell.banner(S.balls > 0 ? "Ball lost. " + S.balls + " left" : "Last ball", 1100, "#FF4D6D"); shell.shake(0.4); if (S.balls <= 0) { endGame(); return; } resetBall(); }
    }
    /* stuck-ball nudge */
    if (Math.hypot(S.vx, S.vz) < 0.2 && S.z < TL - 2) { S.vz += 2; S.vx += rand(-1, 1); }
  }
  ball.position.set(S.x, BR, S.z);
  saverLamp.material.color.setHex(S.assist > 0 ? 0x4ADE80 : 0x24324a);
  const cz = clamp(S.z, -6, 8);
  cam.position.lerp(new THREE.Vector3(S.x * 0.15, 12.5, 14 + cz * 0.12), 1 - Math.pow(0.05, dt)); cam.lookAt(S.x * 0.1, 0, -1.5 + cz * 0.25);
  shell.setHud('<span class="h sky">Ball ' + Math.max(1, (dkey() === "easy" ? 5 : 4) - S.balls) + '</span><span class="h org">x' + S.mult + '</span><span class="h">Score ' + S.score + '</span><span class="h ' + (S.assist > 0 ? "grn" : "") + '">' + (S.assist > 0 ? "Assist " + Math.ceil(S.assist) : S.labT > 0 ? "Lab " + Math.ceil(S.labT) + " s" : "Lab ready") + '</span>');
}
A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
resetBall();
shell.start(update);
