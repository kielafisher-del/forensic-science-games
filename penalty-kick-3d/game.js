/* Crime Lab Cup 3D: an original N64/PS1 style penalty-kick game. Five penalties per stage against the Orange Lab keeper.
   Aim at the goal, time the power meter and shoot. A correct forensic answer before a kick gives a Lab Read: the keeper's
   planned dive is shown, the green power zone widens and evidence-corner hits score double. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, skyDome, Particles, labelTexture, evidenceMarker, blobShadow } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic, ARC = window.TFRArcade;
const stage = shell.stage;

const sky = skyDome(scene, { top: "#0c2240", mid: "#3d7fb0", horizon: "#a9d8ee", bottom: "#24452c", clouds: 8, radius: 300 });
scene.fog = new THREE.Fog(0x8fc3dc, 60, 220);
scene.add(new THREE.HemisphereLight(0xe8f4ff, 0x2a4a2a, 1.05));
const sun = new THREE.DirectionalLight(0xffffff, 0.95); sun.position.set(-8, 20, 10); scene.add(sun);
const rim = new THREE.DirectionalLight(0x7ec8e3, 0.35); rim.position.set(6, 6, -20); scene.add(rim);
const parts = new Particles(scene, 300, 0.18);

/* ---------- pitch ---------- */
const GZ = -11, GW = 3.66, GH = 2.44;
const grassTex = canvasTexture(64, 64, (c, w, h) => {
  for (let y = 0; y < h; y += 16) { c.fillStyle = (y / 16) % 2 ? "#2f8a3e" : "#37984a"; c.fillRect(0, y, w, 16); }
  for (let i = 0; i < 260; i++) { c.fillStyle = Math.random() < 0.5 ? "#2a7d37" : "#3fa553"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 2); }
  dither(c, w, h, 10);
}, [8, 10]);
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(80, 100), new THREE.MeshLambertMaterial({ map: grassTex }));
pitch.rotation.x = -Math.PI / 2; pitch.position.z = -20; scene.add(pitch);
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
function line(x, z, w, d) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); scene.add(m); }
line(0, GZ, 44, 0.12); line(-20.15, GZ + 8.25, 0.12, 16.5); line(20.15, GZ + 8.25, 0.12, 16.5); line(0, GZ + 16.5, 40.3, 0.12);
line(-9.16, GZ + 2.75, 0.12, 5.5); line(9.16, GZ + 2.75, 0.12, 5.5); line(0, GZ + 5.5, 18.32, 0.12);
const spot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 10), lineMat); spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.013, 0); scene.add(spot);

/* goal frame, net */
const postMat = new THREE.MeshLambertMaterial({ color: 0xf4f7fb, flatShading: true });
for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GH, 8), postMat); p.position.set(sx * GW, GH / 2, GZ); scene.add(p); }
const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GW * 2 + 0.12, 8), postMat); bar.rotation.z = Math.PI / 2; bar.position.set(0, GH, GZ); scene.add(bar);
const netTex = canvasTexture(32, 32, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "rgba(240,246,255,0.8)"; for (let x = 0; x <= w; x += 4) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); c.stroke(); } for (let y = 0; y <= h; y += 4) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); c.stroke(); } }, [10, 4]);
const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
const netBack = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2, GH), netMat); netBack.position.set(0, GH / 2, GZ - 1.6); scene.add(netBack);
const netTop = new THREE.Mesh(new THREE.PlaneGeometry(GW * 2, 1.6), netMat); netTop.rotation.x = Math.PI / 2; netTop.position.set(0, GH, GZ - 0.8); scene.add(netTop);
for (const sx of [-1, 1]) { const ns = new THREE.Mesh(new THREE.PlaneGeometry(1.6, GH), netMat); ns.rotation.y = Math.PI / 2; ns.position.set(sx * GW, GH / 2, GZ - 0.8); scene.add(ns); }

/* evidence corner plates (targets) */
const plates = [-1, 1].map((sx, i) => {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 16), new THREE.MeshBasicMaterial({ color: i ? 0x7ec8e3 : 0xf27a1a, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  g.add(ring);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ map: labelTexture("E" + (i + 1), "#0b1220", i ? "#7EC8E3" : "#F27A1A", 32, 20), transparent: true }));
  lbl.position.y = 0.75; g.add(lbl);
  g.position.set(sx * 2.95, 1.95, GZ - 0.02); scene.add(g); return { g, ring, x: sx * 2.95, y: 1.95 };
});

/* stands and crowd */
const standMat = new THREE.MeshLambertMaterial({ color: 0x1a2740, flatShading: true });
const stand = new THREE.Mesh(new THREE.BoxGeometry(60, 6, 8), standMat); stand.position.set(0, 3, GZ - 14); scene.add(stand);
const crowdCols = [0x7ec8e3, 0xf27a1a, 0xff4d6d, 0x4ade80, 0xf4f7fb, 0x9b7bd6];
/* one instanced mesh for the whole crowd: 160 fans in a single draw call */
const CROWD_N = 160, crowdMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1.0, 0.6), new THREE.MeshLambertMaterial({ flatShading: true }), CROWD_N);
const crowd = [], cM = new THREE.Matrix4(), cC = new THREE.Color();
for (let r = 0; r < 4; r++) for (let i = 0; i < 40; i++) {
  const k = r * 40 + i, d = { x: -28 + i * 1.4 + (r % 2) * 0.7, y: 6.4 + r * 1.1, z: GZ - 11 - r * 1.2, j: 0, ph: Math.random() * 6 };
  crowd.push(d); cM.makeTranslation(d.x, d.y, d.z); crowdMesh.setMatrixAt(k, cM); crowdMesh.setColorAt(k, cC.setHex(crowdCols[(i * 7 + r * 3) % crowdCols.length]));
}
scene.add(crowdMesh);
const banner = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.2), new THREE.MeshBasicMaterial({ map: labelTexture("CRIME LAB CUP   SKY LAB vs ORANGE LAB", "#0b1220", "#7EC8E3", 512, 28) }));
banner.position.set(0, 1.0, GZ - 9.9); scene.add(banner);
const board = new THREE.Mesh(new THREE.BoxGeometry(26, 2.0, 0.3), standMat); board.position.set(0, 1.0, GZ - 10.1); scene.add(board);
[[-6, -3], [6, -3], [-8, -8], [8, -8]].forEach(([x, z], k) => { const m = evidenceMarker(k + 1, k % 2 ? "#7EC8E3" : "#F27A1A"); m.position.set(x, 0, z); scene.add(m); });

/* ---------- players ---------- */
function player(shirt, shorts, skin, gloves) {
  const g = new THREE.Group();
  const mS = new THREE.MeshLambertMaterial({ color: shirt, flatShading: true }), mK = new THREE.MeshLambertMaterial({ color: skin, flatShading: true });
  const mP = new THREE.MeshLambertMaterial({ color: shorts, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x1a1f2b, flatShading: true });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), mS); torso.position.y = 1.2; g.add(torso);
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.32), mP); hips.position.y = 0.72; g.add(hips);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), mK); head.position.y = 1.78; g.add(head);
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), dark); hair.position.y = 1.97; g.add(hair);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(sx * 0.15, 0.62, 0); g.add(leg);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), mK); l.position.y = -0.29; leg.add(l);
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.19), mS); sock.position.y = -0.45; leg.add(sock);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.32), dark); boot.position.set(0, -0.58, 0.05); leg.add(boot);
    legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(sx * 0.4, 1.5, 0); g.add(arm);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.14), mK); a.position.y = -0.3; arm.add(a);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(gloves ? 0.2 : 0.12, gloves ? 0.2 : 0.12, gloves ? 0.2 : 0.12), gloves ? new THREE.MeshLambertMaterial({ color: gloves }) : mK); hand.position.y = -0.64; arm.add(hand);
    arm.rotation.z = sx * 0.2; arms.push(arm);
  }
  const sh = blobShadow(0.55, 0.3); sh.position.y = 0.02; g.add(sh);
  g.userData = { legs, arms };
  return g;
}
const keeper = player(0xf27a1a, 0x3a1d08, 0x8d5a3b, 0x7ec8e3); keeper.position.set(0, 0, GZ + 0.3); scene.add(keeper);
const kicker = player(0x7ec8e3, 0x0f2a44, 0xd9a37a, 0); kicker.rotation.y = Math.PI; scene.add(kicker);
const ballTex = canvasTexture(64, 32, (c, w, h) => {
  c.fillStyle = "#f4f7fb"; c.fillRect(0, 0, w, h); c.fillStyle = "#0b1220";
  for (let i = 0; i < 6; i++) { const x = 5 + i * 10.5, y = i % 2 ? 22 : 9; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; c.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); } c.fill(); }
  c.strokeStyle = "#7ec8e3"; c.lineWidth = 1; c.beginPath(); c.ellipse(32, 16, 6, 6, 0, 0, 7); c.stroke();
});
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshLambertMaterial({ map: ballTex })); scene.add(ball);
const bshadow = blobShadow(0.14, 0.4); scene.add(bshadow);

/* aim reticle on the goal plane, keeper read arrow */
const ret = new THREE.Group();
const retRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 16), new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, depthTest: false, transparent: true }));
ret.add(retRing); const retDot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); ret.add(retDot);
ret.renderOrder = 5; scene.add(ret);
const readArrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 4), new THREE.MeshBasicMaterial({ color: 0xff4d6d, depthTest: false }));
readArrow.renderOrder = 6; readArrow.visible = false; scene.add(readArrow);

/* power meter */
const meter = document.createElement("div");
meter.style.cssText = "position:absolute;right:12px;top:96px;width:20px;height:40%;background:rgba(8,16,29,.8);border:2px solid #fff;border-radius:6px;overflow:hidden;display:none;z-index:3";
meter.innerHTML = '<b style="position:absolute;left:0;right:0;background:rgba(74,222,128,.45)"></b><i style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#F27A1A,#7EC8E3)"></i>';
stage.appendChild(meter);
const zoneEl = meter.firstChild, fillEl = meter.lastChild;

/* ---------- state ---------- */
const STAGE_P = [{ read: 0.3, kspeed: 5.5, meter: 1.0, kicks: 5 }, { read: 0.45, kspeed: 6.5, meter: 1.25, kicks: 5 }, { read: 0.6, kspeed: 7.5, meter: 1.5, kicks: 5 }];
const DIFF_K = { easy: 0.75, normal: 1, hard: 1.2 };
function SP() { return STAGE_P[((ARC && ARC.stage) || 1) - 1]; }
function dk() { return DIFF_K[ARC ? ARC.diff() : "normal"] || 1; }
const S = { mode: "title", phase: "aim", kick: 0, goals: 0, corners: 0, score: 0, aim: new THREE.Vector2(0, 1.2), power: 0, dir: 1, labRead: false, asked: false, bp: new THREE.Vector3(0, 0.11, 0), bv: new THREE.Vector3(), t: 0, dive: new THREE.Vector2(), kp: new THREE.Vector2(0, 1), crossed: false, result: "", timer: 0, run: 0, streak: 0 };
window.TFRGame = S;
const ZONE = 0.8;
function zoneW() { return S.labRead ? 0.22 : 0.12; }

function resetKick() {
  S.phase = "aim"; S.bp.set(0, 0.11, 0); S.bv.set(0, 0, 0); S.crossed = false; S.result = ""; S.power = 0; S.labRead = false; S.asked = false; S.run = 0;
  keeper.position.set(0, 0, GZ + 0.3); keeper.rotation.set(0, 0, 0); S.kp.set(0, 1);
  kicker.position.set(-1.7, 0, 1.0); kicker.rotation.y = Math.PI - 0.6;
  readArrow.visible = false; meter.style.display = "none";
  ball.position.copy(S.bp);
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  Object.assign(S, { mode: "play", kick: 1, goals: 0, corners: 0, score: 0, streak: 0 }); S.aim.set(0, 1.2);
  resetKick(); shell.clearPressed();
  shell.banner("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : "") + "  Kick 1 of " + SP().kicks, 1500, "#7EC8E3");
}
function endGame() {
  S.mode = "over"; meter.style.display = "none";
  const st = A.stats();
  S.score += st.right * 50 + (S.goals === SP().kicks ? 300 : 0);
  const b = saveBest("penalty", S.score);
  document.getElementById("end-card").innerHTML = '<h2>' + (S.goals >= 3 ? "Sky Lab wins the shootout" : "Orange Lab keeper holds firm") + '</h2>' +
    '<p>Goals: <b>' + S.goals + '</b> of ' + SP().kicks + '. Evidence corners: ' + S.corners + (S.goals === SP().kicks ? ". Perfect round: +300" : "") + '</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}
let asking = false;
async function askLab() {
  if (asking || S.asked || S.mode !== "play" || S.phase !== "aim") return;
  asking = true; S.asked = true;
  const r = await A.ask(stage, { seconds: 14, moment: "Lab Read: answer correctly to read the keeper", reward: "Keeper read. Wider power zone, double evidence corners.", miss: "No read this kick." });
  asking = false; shell.clearPressed();
  if (r.correct) { S.labRead = true; planDive(true); shell.banner("Lab Read: keeper dive shown", 1000, "#4ADE80"); }
}
function planDive(show) {
  /* the keeper commits to a side when the kicker starts the run-up; a Lab Read reveals it early */
  const side = Math.random() < 0.5 ? -1 : 1;
  S.plan = { x: side * rand(1.2, 3.0), y: rand(0.4, 1.9) };
  if (show) { readArrow.visible = true; readArrow.position.set(S.plan.x, S.plan.y + 0.9, GZ + 0.6); readArrow.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2; }
}
function shoot() {
  const p = S.power;
  const err = Math.abs(p - ZONE), inZone = err <= zoneW() / 2;
  const speed = 16 + p * 14;
  let tx = S.aim.x, ty = S.aim.y;
  const scatter = inZone ? 0.05 : 0.15 + err * 2.2;
  tx += rand(-scatter, scatter); ty += rand(-scatter, scatter) + (p > ZONE + 0.12 ? (p - ZONE) * 5 : 0) - (p < 0.45 ? (0.45 - p) * 1.5 : 0);
  const T = Math.abs(GZ) / speed, g = 9.8;
  S.bv.set(tx / T, (ty - 0.11 + 0.5 * g * T * T) / T, GZ / T);
  S.phase = "flight"; S.t = 0; meter.style.display = "none";
  /* keeper decision */
  if (!S.plan) planDive(false);
  const read = SP().read * dk() * (S.labRead ? 0.5 : 1);
  if (Math.random() < read) S.dive.set(clamp(tx, -GW + 0.4, GW - 0.4), clamp(ty, 0.3, 2.1)); else S.dive.set(S.plan.x, S.plan.y);
  S.plan = null;
  shell.sfx("hit"); shell.shake(0.15); parts.burst(S.bp.clone(), 10, 0xffffff, 2, 6, 0.4);
  if (inZone) shell.banner("Clean strike", 500, "#7EC8E3");
}
function finishKick(res, pts, color) {
  S.result = res; S.phase = "done"; S.timer = 1.8;
  if (pts > 0) { S.score += pts; S.goals++; S.streak++; } else S.streak = 0;
  shell.banner(res + (pts > 0 ? " +" + pts : ""), 1500, color);
  if (pts > 0) { shell.sfx("score"); crowd.forEach((d, i) => { d.j = 0.6 + (i % 5) * 0.08; }); parts.burst(new THREE.Vector3(S.bp.x, S.bp.y, GZ - 0.6), 40, 0x4ade80, 5, 5, 0.9); shell.flash("#4ADE80", 0.22); }
  else { shell.shake(0.35); }
}
function updateFlight(dt) {
  S.t += dt;
  const steps = 3, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const pz = S.bp.z;
    S.bv.y -= 9.8 * h; S.bp.addScaledVector(S.bv, h);
    if (S.bp.y < 0.11) { S.bp.y = 0.11; S.bv.y = Math.abs(S.bv.y) * 0.45; S.bv.x *= 0.85; S.bv.z *= 0.85; }
    if (!S.crossed && S.bp.z <= GZ + 0.4) {
      /* keeper save check before the line */
      const kd = Math.hypot(S.bp.x - S.kp.x, S.bp.y - S.kp.y);
      const reach = 0.75 + 0.1 * ((ARC && ARC.stage) || 1);
      if (kd < reach && Math.abs(S.bp.x) < GW + 0.3 && S.bp.y < GH + 0.3) {
        S.crossed = true; S.bv.set(-S.bv.x * 0.3 + (S.bp.x - S.kp.x) * 3, 3, -S.bv.z * 0.35);
        shell.sfx("bounce"); finishKick("Saved by the keeper", 0, "#FF4D6D"); return;
      }
    }
    if (!S.crossed && pz > GZ && S.bp.z <= GZ) {
      S.crossed = true;
      const ax = Math.abs(S.bp.x);
      if (Math.abs(ax - GW) < 0.17 && S.bp.y < GH + 0.1 || Math.abs(S.bp.y - GH) < 0.17 && ax < GW + 0.1) {
        S.bv.z = -S.bv.z * 0.5; S.bv.x *= 0.6; shell.sfx("ding"); shell.shake(0.5); finishKick("Off the woodwork", 0, "#FF4D6D"); return;
      }
      if (ax < GW && S.bp.y < GH) {
        let pts = 100 + Math.round(clamp(Math.hypot(S.bv.x, S.bv.z) - 16, 0, 14) * 4);
        const pl = plates.find((q) => Math.hypot(S.bp.x - q.x, S.bp.y - q.y) < 0.55);
        if (pl) { pts += S.labRead ? 300 : 150; S.corners++; shell.sfx("checkpoint"); pl.ring.material.opacity = 1; pl.flash = 1; }
        finishKick(pl ? "Evidence corner goal" : "Goal", pts, "#4ADE80");
      } else finishKick(S.bp.y >= GH ? "Over the bar" : "Wide of the post", 0, "#FF4D6D");
      return;
    }
    if (S.crossed && S.bp.z < GZ - 1.5) { S.bp.z = GZ - 1.5; S.bv.z = Math.abs(S.bv.z) * 0.15; S.bv.x *= 0.3; }
  }
}

function update(dt, t) {
  { let dirty = false; crowd.forEach((d, k) => { if (d.j > 0 || d.up) { d.j = Math.max(0, d.j - dt); const y = d.j > 0 ? Math.abs(Math.sin(t * 12 + d.ph)) * 0.35 : 0; d.up = d.j > 0; cM.makeTranslation(d.x, d.y + y, d.z); crowdMesh.setMatrixAt(k, cM); dirty = true; } }); if (dirty) crowdMesh.instanceMatrix.needsUpdate = true; }
  plates.forEach((q) => { q.g.rotation.z = Math.sin(t * 1.5) * 0.05; if (q.flash > 0) { q.flash -= dt; q.ring.scale.setScalar(1 + q.flash * 0.4); } });
  parts.update(dt);
  if (S.mode !== "play") {
    cam.position.set(Math.sin(t * 0.2) * 5, 3.2, 6); cam.lookAt(0, 1.2, GZ);
    ball.position.set(0, 0.11, 0); ret.visible = false;
    keeper.position.x = Math.sin(t * 1.2) * 0.8;
    shell.setHud('<span class="h sky">Crime Lab Cup</span>');
    return;
  }
  const ks = SP().kspeed * dk();
  if (S.phase === "aim" || S.phase === "power") {
    const ax = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
    const ay = (shell.down("ArrowUp", "w") ? 1 : 0) - (shell.down("ArrowDown", "s") ? 1 : 0);
    S.aim.x = clamp(S.aim.x + ax * dt * 3.2, -GW - 0.4, GW + 0.4); S.aim.y = clamp(S.aim.y + ay * dt * 2.2, 0.15, GH + 0.5);
    if (shell.hit("q", "e", "n")) askLab();
    keeper.position.x = Math.sin(t * 2.4) * 0.35; S.kp.set(keeper.position.x, 1.0);
  }
  if (S.phase === "aim") {
    if (shell.hit(" ", "j", "Enter")) { S.phase = "power"; S.power = 0; S.dir = 1; meter.style.display = "block"; if (!S.plan) planDive(false); shell.sfx("click"); }
  } else if (S.phase === "power") {
    S.power += S.dir * dt * 1.1 * SP().meter * dk();
    if (S.power >= 1) { S.power = 1; S.dir = -1; } if (S.power <= 0) { S.power = 0; S.dir = 1; }
    fillEl.style.height = (S.power * 100) + "%";
    const zw = zoneW(); zoneEl.style.bottom = ((ZONE - zw / 2) * 100) + "%"; zoneEl.style.height = (zw * 100) + "%";
    if (shell.hit(" ", "j", "Enter")) { S.phase = "runup"; S.run = 0; }
  } else if (S.phase === "runup") {
    S.run += dt;
    kicker.position.lerp(new THREE.Vector3(-0.35, 0, 0.45), Math.min(1, dt * 7));
    kicker.userData.legs[0].rotation.x = Math.sin(S.run * 22) * 0.8; kicker.userData.legs[1].rotation.x = -Math.sin(S.run * 22) * 0.8;
    if (S.run > 0.35) { kicker.userData.legs[1].rotation.x = -1.2; shoot(); }
  } else if (S.phase === "flight") {
    /* keeper dives after a short reaction */
    const react = 0.16;
    if (S.t > react) {
      const tx = S.dive.x, ty = S.dive.y;
      const dx = tx - S.kp.x, dy = ty - S.kp.y, d = Math.hypot(dx, dy);
      if (d > 0.01) { const m = Math.min(d, ks * dt); S.kp.x += dx / d * m; S.kp.y += dy / d * m; }
      keeper.position.x = S.kp.x; keeper.position.y = Math.max(0, S.kp.y - 1.0);
      keeper.rotation.z = clamp(-(S.kp.x) * 0.45, -1.3, 1.3);
      keeper.userData.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 2.6; });
    }
    updateFlight(dt);
  } else if (S.phase === "done") {
    updateFlight(dt);
    S.timer -= dt;
    if (S.timer <= 0) {
      keeper.userData.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.2; });
      if (S.kick >= SP().kicks) { endGame(); return; }
      S.kick++; resetKick(); shell.banner("Kick " + S.kick + " of " + SP().kicks, 900, "#7EC8E3");
    }
  }
  ball.position.copy(S.bp); ball.rotation.x -= S.bv.z * dt * 3; ball.rotation.z += S.bv.x * dt * 3;
  bshadow.position.set(S.bp.x, 0.02, S.bp.z); bshadow.scale.setScalar(clamp(1 - S.bp.y * 0.15, 0.4, 1));
  ret.visible = S.phase === "aim" || S.phase === "power"; ret.position.set(S.aim.x, S.aim.y, GZ + 0.05);
  retRing.material.color.setHex(S.labRead ? 0x4ade80 : 0x7ec8e3); retRing.rotation.z = t;
  const camTarget = S.phase === "flight" || S.phase === "done" ? new THREE.Vector3(S.bp.x * 0.3, 1.9, 3.2 + S.bp.z * 0.25) : new THREE.Vector3(0.6, 2.15, 5.0);
  cam.position.lerp(camTarget, 1 - Math.pow(0.02, dt)); cam.lookAt(S.aim.x * 0.15, 1.15, GZ);
  shell.setHud('<span class="h sky">Kick ' + S.kick + '/' + SP().kicks + '</span><span class="h org">Goals ' + S.goals + '</span><span class="h">Score ' + S.score + '</span><span class="h ' + (S.asked ? "" : "grn") + '">' + (S.labRead ? "Lab Read on" : S.asked ? "Lab used" : "Lab ready") + '</span><span class="h grn">Q ' + A.stats().right + '/' + A.stats().asked + '</span>');
}
A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
resetKick();
shell.start(update);
