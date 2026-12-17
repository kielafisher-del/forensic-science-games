/* Lab Hoops 3D: an original N64/PS1 style free-throw challenge in a crime-lab gym. Make as many shots as you can before
   the evidence clock runs out. Aim, time the power meter, and use a correct forensic answer to earn Steady Hands:
   a wider green zone and a shot preview for the next shots. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, Particles, labelTexture, evidenceMarker, blobShadow, sceneTape } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic, ARC = window.TFRArcade;
const stage = shell.stage;

scene.background = new THREE.Color(0x101a2c);
scene.fog = new THREE.Fog(0x101a2c, 18, 46);
scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x3a2a20, 0.85));
const key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(3, 12, 6); scene.add(key);
const fill = new THREE.PointLight(0x7ec8e3, 0.8, 30); fill.position.set(-5, 6, -6); scene.add(fill);
const warm = new THREE.PointLight(0xf27a1a, 0.6, 30); warm.position.set(6, 5, -2); scene.add(warm);
const parts = new Particles(scene, 300, 0.12);

/* ---------- gym ---------- */
const floorTex = canvasTexture(64, 64, (c, w, h) => {
  for (let x = 0; x < w; x += 8) { c.fillStyle = (x / 8) % 2 ? "#c99a62" : "#d4a86f"; c.fillRect(x, 0, 8, h); }
  c.fillStyle = "#b78852"; for (let i = 0; i < 40; i++) c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 4);
  dither(c, w, h, 10);
}, [6, 6]);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshLambertMaterial({ map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.position.z = -4; scene.add(floor);
const paint = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 5.8), new THREE.MeshLambertMaterial({ color: 0x1d4e6e })); paint.rotation.x = -Math.PI / 2; paint.position.set(0, 0.005, -2.0); scene.add(paint);
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const ftl = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 0.06), lineMat); ftl.rotation.x = -Math.PI / 2; ftl.position.set(0, 0.008, 0.9); scene.add(ftl);
const arc = new THREE.Mesh(new THREE.RingGeometry(6.7, 6.76, 48, 1, Math.PI * 1.08, Math.PI * 0.84), lineMat); arc.rotation.x = -Math.PI / 2; arc.position.set(0, 0.008, -4.6); scene.add(arc);
const wallMat = new THREE.MeshLambertMaterial({ color: 0x1a2740, flatShading: true });
const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), wallMat); back.position.set(0, 6, -9); scene.add(back);
for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), wallMat); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 11, 6, -2); scene.add(w); }
const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshBasicMaterial({ map: labelTexture("LAB HOOPS  EVIDENCE CLOCK", "#0b1220", "#7EC8E3", 512, 40) })); sign.position.set(0, 7.2, -8.95); scene.add(sign);
const tapeA = sceneTape(new THREE.Vector3(-10.9, 1.2, -8), new THREE.Vector3(-10.9, 1.2, 4)); if (tapeA) scene.add(tapeA);
const tapeB = sceneTape(new THREE.Vector3(10.9, 1.2, 4), new THREE.Vector3(10.9, 1.2, -8)); if (tapeB) scene.add(tapeB);
[[-4, 2], [4, 2], [-5, -6], [5, -6]].forEach(([x, z], k) => { const m = evidenceMarker(k + 1, k % 2 ? "#7EC8E3" : "#F27A1A"); m.position.set(x, 0, z); scene.add(m); });
for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.5), new THREE.MeshBasicMaterial({ color: 0xeaf6ff })); l.position.set(-5 + (i % 3) * 5, 10, -6 + Math.floor(i / 3) * 6); scene.add(l); }

/* hoop: post, backboard, rim, net */
const hoop = new THREE.Group(); scene.add(hoop);
const RIM_Y = 3.05, RIM_R = 0.23, BALL_R = 0.12, RIM_Z = -4.6, BOARD_Z = RIM_Z - 0.38;
const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), new THREE.MeshLambertMaterial({ color: 0x2a3340 })); pole.position.set(0, 1.8, BOARD_Z - 1.0); hoop.add(pole);
const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.0), new THREE.MeshLambertMaterial({ color: 0x2a3340 })); arm.position.set(0, 3.4, BOARD_Z - 0.5); hoop.add(arm);
const boardTex = canvasTexture(64, 40, (c, w, h) => { c.fillStyle = "rgba(220,240,255,0.92)"; c.fillRect(0, 0, w, h); c.strokeStyle = "#ff4d6d"; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2); c.strokeRect(22, 18, 20, 15); });
const boardM = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 0.05), new THREE.MeshLambertMaterial({ map: boardTex })); boardM.position.set(0, RIM_Y + 0.4, BOARD_Z); hoop.add(boardM);
const rimM = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, 0.02, 6, 20), new THREE.MeshLambertMaterial({ color: 0xf27a1a })); rimM.rotation.x = Math.PI / 2; rimM.position.set(0, RIM_Y, RIM_Z); hoop.add(rimM);
const netTex = canvasTexture(32, 16, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,0.9)"; for (let x = -16; x < w + 16; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 8, h); c.stroke(); c.beginPath(); c.moveTo(x + 8, 0); c.lineTo(x, h); c.stroke(); } }, [3, 1]);
const net = new THREE.Mesh(new THREE.CylinderGeometry(RIM_R, RIM_R * 0.6, 0.42, 12, 1, true), new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
net.position.set(0, RIM_Y - 0.21, RIM_Z); hoop.add(net);

/* shooter */
function shooter() {
  const g = new THREE.Group();
  const mS = new THREE.MeshLambertMaterial({ color: 0x7ec8e3, flatShading: true }), mK = new THREE.MeshLambertMaterial({ color: 0xa8714a, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x0f2a44, flatShading: true }), white = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, 0.32), mS); torso.position.y = 1.25; g.add(torso);
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: labelTexture("7", "#0b1220", "#ffffff", 32, 32) })); num.position.set(0, 1.3, 0.165); num.rotation.y = Math.PI; num.position.z = -0.165; g.add(num);
  const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.34), dark); shorts.position.y = 0.72; g.add(shorts);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), mK); head.position.y = 1.83; g.add(head);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), white); band.position.y = 1.9; g.add(band);
  const legs = [];
  for (const sx of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.18), mK); l.position.set(sx * 0.15, 0.3, 0); g.add(l); legs.push(l);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.34), white); shoe.position.set(sx * 0.15, 0.06, -0.04); g.add(shoe);
  }
  const arms = new THREE.Group(); arms.position.set(0, 1.55, 0); g.add(arms);
  for (const sx of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), mK); a.position.set(sx * 0.2, 0.25, -0.1); a.rotation.x = -0.4; arms.add(a); }
  const sh = blobShadow(0.5, 0.3); sh.position.y = 0.02; g.add(sh);
  g.userData = { arms, legs };
  return g;
}
const me = shooter(); scene.add(me);
const ballTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#e0702a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2a1408"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.35, h * 0.5, 0, 0, 7); c.stroke(); dither(c, w, h, 12); });
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 12, 8), new THREE.MeshLambertMaterial({ map: ballTex })); scene.add(ball);
const bshadow = blobShadow(0.16, 0.4); scene.add(bshadow);
const dots = []; for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0x4ade80 })); d.visible = false; scene.add(d); dots.push(d); }
const aimMark = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.1, 12), new THREE.MeshBasicMaterial({ color: 0x7ec8e3, side: THREE.DoubleSide, depthTest: false })); aimMark.renderOrder = 5; scene.add(aimMark);

const meter = document.createElement("div");
meter.style.cssText = "position:absolute;right:12px;top:96px;width:20px;height:40%;background:rgba(8,16,29,.8);border:2px solid #fff;border-radius:6px;overflow:hidden;display:none;z-index:3";
meter.innerHTML = '<b style="position:absolute;left:0;right:0;background:rgba(74,222,128,.5)"></b><i style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#F27A1A,#7EC8E3)"></i>';
stage.appendChild(meter);
const zoneEl = meter.firstChild, fillEl = meter.lastChild;

/* ---------- state ---------- */
const STAGE_P = [{ time: 50, meter: 1.0, spots: false, move: 0 }, { time: 50, meter: 1.2, spots: true, move: 0 }, { time: 50, meter: 1.35, spots: true, move: 1.1 }];
const DIFF_T = { easy: 1.15, normal: 1, hard: 0.9 };
function SP() { return STAGE_P[((ARC && ARC.stage) || 1) - 1]; }
function dkey() { return ARC ? ARC.diff() : "normal"; }
const ZONE = 0.72;
const S = { mode: "title", phase: "aim", time: 0, score: 0, made: 0, shots: 0, swish: 0, streak: 0, best: 0, aimX: 0, power: 0, dir: 1, steady: 0, labT: 0, spot: new THREE.Vector3(0, 0, 0.6), bp: new THREE.Vector3(), bv: new THREE.Vector3(), hx: 0, scored: false, rimHits: 0, timer: 0, ft: 0 };
window.TFRGame = S;
function zoneW() { return S.steady > 0 ? 0.2 : 0.1; }
function rimPos() { return new THREE.Vector3(S.hx, RIM_Y, RIM_Z); }
function newSpot() {
  if (SP().spots && S.made > 0) { const a = rand(-0.9, 0.9), d = rand(4.6, 6.4); S.spot.set(Math.sin(a) * d, 0, RIM_Z + Math.cos(a) * d); }
  else S.spot.set(0, 0, RIM_Z + 4.6);
}
function readyBall() {
  S.phase = "aim"; S.scored = false; S.rimHits = 0; S.power = 0; S.ft = 0;
  S.bp.set(S.spot.x, 2.05, S.spot.z - 0.25); S.bv.set(0, 0, 0);
  me.position.set(S.spot.x, 0, S.spot.z + 0.05); me.rotation.y = Math.atan2(S.spot.x - S.hx, S.spot.z - RIM_Z) + Math.PI;
  meter.style.display = "none";
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  Object.assign(S, { mode: "play", time: Math.round(SP().time * (DIFF_T[dkey()] || 1)), score: 0, made: 0, shots: 0, swish: 0, streak: 0, best: 0, aimX: 0, steady: 0, labT: 0 });
  newSpot(); readyBall(); shell.clearPressed();
  shell.banner("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : ""), 1400, "#7EC8E3");
}
function endGame() {
  S.mode = "over"; meter.style.display = "none"; dots.forEach((d) => { d.visible = false; });
  const st = A.stats(); S.score += st.right * 50;
  const b = saveBest("hoops", S.score);
  const pct = S.shots ? Math.round(S.made / S.shots * 100) : 0;
  document.getElementById("end-card").innerHTML = '<h2>Evidence clock expired</h2>' +
    '<p>Made <b>' + S.made + '</b> of ' + S.shots + ' (' + pct + '%). Swishes: ' + S.swish + '. Best run: ' + S.best + '</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}
let asking = false;
async function askLab() {
  if (asking || S.mode !== "play" || S.labT > 0 || S.phase !== "aim") return;
  asking = true;
  const r = await A.ask(stage, { seconds: 12, moment: "Steady Hands: answer correctly to steady your shot", reward: "Steady Hands for 8 seconds: wider green zone and a shot preview.", miss: "No steady hands this time." });
  asking = false; S.labT = 7; shell.clearPressed();
  if (r.correct) { S.steady = 8; shell.banner("Steady Hands", 900, "#4ADE80"); }
}
/* launch velocity that would drop the ball through the rim center at a 52 degree arc */
function idealVel(target) {
  const dx = target.x - S.bp.x, dz = target.z - S.bp.z, d = Math.hypot(dx, dz), dy = target.y - S.bp.y;
  const ang = 52 * Math.PI / 180, g = 9.8;
  const v = Math.sqrt(g * d * d / (2 * Math.cos(ang) * Math.cos(ang) * (d * Math.tan(ang) - dy)));
  return { v, ang, ux: dx / d, uz: dz / d };
}
function launchVel(p, aimX) {
  const tgt = rimPos(); tgt.x += aimX;
  const iv = idealVel(tgt);
  const v = iv.v * (1 + (p - ZONE) * 0.32);
  return new THREE.Vector3(iv.ux * v * Math.cos(iv.ang), v * Math.sin(iv.ang), iv.uz * v * Math.cos(iv.ang));
}
function shoot() {
  S.shots++;
  const err = Math.abs(S.power - ZONE), inZone = err <= zoneW() / 2;
  const p = inZone ? ZONE + (S.power - ZONE) * 0.15 : S.power;
  S.bv.copy(launchVel(p, S.aimX + rand(-0.03, 0.03)));
  S.phase = "flight"; S.ft = 0; meter.style.display = "none";
  me.userData.arms.rotation.x = -2.4; shell.sfx("whoosh");
}
function scored(swish) {
  S.scored = true; S.made++; S.streak++; S.best = Math.max(S.best, S.streak);
  const pts = 100 + (swish ? 50 : 0) + Math.min(S.streak - 1, 5) * 20 + (SP().spots && Math.hypot(S.spot.x - S.hx, S.spot.z - RIM_Z) > 6.0 ? 100 : 0);
  S.score += pts; if (swish) S.swish++;
  shell.banner((swish ? "Swish" : "Bucket") + " +" + pts + (S.streak > 1 ? "  run " + S.streak : ""), 900, "#4ADE80");
  shell.sfx(swish ? "score" : "ding");
  parts.burst(rimPos().add(new THREE.Vector3(0, -0.3, 0)), 26, 0x4ade80, 3, 4, 0.7);
  net.scale.y = 1.35; if (S.streak >= 3) shell.flash("#4ADE80", 0.18);
}
function updateBall(dt) {
  S.ft += dt;
  const steps = 4, h = dt / steps, R = rimPos();
  for (let i = 0; i < steps; i++) {
    const py = S.bp.y;
    S.bv.y -= 9.8 * h; S.bp.addScaledVector(S.bv, h);
    /* backboard */
    if (S.bp.z < BOARD_Z + BALL_R + 0.03 && S.bp.z > BOARD_Z - 0.2 && Math.abs(S.bp.x - S.hx) < 0.9 && Math.abs(S.bp.y - (RIM_Y + 0.4)) < 0.53 && S.bv.z < 0) { S.bv.z = -S.bv.z * 0.55; S.bp.z = BOARD_Z + BALL_R + 0.03; shell.sfx("bounce"); }
    /* rim: torus ring collision approximated by distance to the nearest ring point */
    const dx = S.bp.x - R.x, dz = S.bp.z - R.z, hd = Math.hypot(dx, dz) || 1e-4;
    const nx = R.x + dx / hd * RIM_R, nz = R.z + dz / hd * RIM_R;
    const rx = S.bp.x - nx, ry = S.bp.y - R.y, rz = S.bp.z - nz, rd = Math.hypot(rx, ry, rz);
    if (rd < BALL_R + 0.02) {
      const ux = rx / rd, uy = ry / rd, uz = rz / rd, vn = S.bv.x * ux + S.bv.y * uy + S.bv.z * uz;
      if (vn < 0) { S.bv.x -= 1.6 * vn * ux; S.bv.y -= 1.6 * vn * uy; S.bv.z -= 1.6 * vn * uz; S.bv.multiplyScalar(0.78); S.rimHits++; shell.sfx("bounce"); }
      S.bp.set(nx + ux * (BALL_R + 0.021), R.y + uy * (BALL_R + 0.021), nz + uz * (BALL_R + 0.021));
    }
    /* make: center passes down through the rim plane inside the ring */
    if (!S.scored && py >= R.y && S.bp.y < R.y && S.bv.y < 0 && hd < RIM_R - BALL_R * 0.5) { scored(S.rimHits === 0); S.bv.x *= 0.3; S.bv.z *= 0.3; }
    if (S.bp.y < BALL_R) { S.bp.y = BALL_R; S.bv.y = Math.abs(S.bv.y) * 0.55; S.bv.x *= 0.8; S.bv.z *= 0.8; if (Math.abs(S.bv.y) > 1) shell.sfx("bounce"); }
  }
  if (S.ft > 2.6 || (S.bp.y < 0.6 && S.ft > 1.0)) {
    if (!S.scored) { S.streak = 0; shell.banner(S.rimHits ? "Rimmed out" : "Miss", 600, "#FF4D6D"); }
    S.phase = "reset"; S.timer = 0.35;
  }
}
function update(dt, t) {
  parts.update(dt);
  net.scale.y += (1 - net.scale.y) * Math.min(1, dt * 6);
  if (S.mode !== "play") {
    cam.position.set(Math.sin(t * 0.25) * 3, 3.0, 4.5); cam.lookAt(0, 2.6, RIM_Z);
    ball.position.set(Math.sin(t * 2) * 0.3, 0.12 + Math.abs(Math.sin(t * 4)) * 0.9, 0.2); aimMark.visible = false;
    shell.setHud('<span class="h sky">Lab Hoops</span>');
    return;
  }
  S.time -= dt; S.steady = Math.max(0, S.steady - dt); S.labT = Math.max(0, S.labT - dt);
  if (SP().move) { S.hx = Math.sin(t * 0.8) * SP().move; hoop.position.x = S.hx; }
  if (shell.hit("q", "e", "n")) askLab();
  if (S.phase === "aim" || S.phase === "power") {
    const ax = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
    S.aimX = clamp(S.aimX + ax * dt * 0.6, -0.5, 0.5);
    if (!ax) S.aimX *= Math.pow(0.6, dt);
  }
  if (S.phase === "aim") {
    if (S.time <= 0) { endGame(); return; }
    if (shell.hit(" ", "j", "Enter")) { S.phase = "power"; S.power = 0; S.dir = 1; meter.style.display = "block"; shell.sfx("click"); }
  } else if (S.phase === "power") {
    S.power += S.dir * dt * 1.15 * SP().meter * (dkey() === "hard" ? 1.15 : dkey() === "easy" ? 0.85 : 1);
    if (S.power >= 1) { S.power = 1; S.dir = -1; } if (S.power <= 0) { S.power = 0; S.dir = 1; }
    fillEl.style.height = (S.power * 100) + "%";
    const zw = zoneW(); zoneEl.style.bottom = ((ZONE - zw / 2) * 100) + "%"; zoneEl.style.height = (zw * 100) + "%";
    if (shell.hit(" ", "j", "Enter")) shoot();
  } else if (S.phase === "flight") updateBall(dt);
  else if (S.phase === "reset") {
    S.timer -= dt; if (S.timer <= 0) { if (S.time <= 0) { endGame(); return; } if (S.scored) newSpot(); readyBall(); me.userData.arms.rotation.x = 0; }
  }
  /* preview arc during Steady Hands */
  const showDots = S.steady > 0 && (S.phase === "aim" || S.phase === "power");
  if (showDots) {
    const v = launchVel(ZONE, S.aimX), p = S.bp.clone();
    for (let i = 0; i < dots.length; i++) { const tt = (i + 1) * 0.07; dots[i].position.set(p.x + v.x * tt, p.y + v.y * tt - 4.9 * tt * tt, p.z + v.z * tt); dots[i].visible = true; }
  } else dots.forEach((d) => { d.visible = false; });
  aimMark.visible = S.phase === "aim" || S.phase === "power"; aimMark.position.set(S.hx + S.aimX, RIM_Y + 0.02, RIM_Z); aimMark.rotation.x = -Math.PI / 2;
  ball.position.copy(S.bp); if (S.phase === "flight") { ball.rotation.x -= dt * 9; }
  bshadow.position.set(S.bp.x, 0.02, S.bp.z); bshadow.scale.setScalar(clamp(1 - S.bp.y * 0.15, 0.3, 1));
  const behind = new THREE.Vector3(S.spot.x * 1.08, 2.55, S.spot.z + 2.6);
  cam.position.lerp(behind, 1 - Math.pow(0.02, dt)); cam.lookAt(S.hx * 0.7 + S.spot.x * 0.3, 2.65, RIM_Z);
  shell.setHud('<span class="h sky">' + Math.max(0, Math.ceil(S.time)) + ' s</span><span class="h org">Made ' + S.made + '/' + S.shots + '</span><span class="h">Score ' + S.score + '</span><span class="h ' + (S.steady > 0 ? "grn" : "") + '">' + (S.steady > 0 ? "Steady " + Math.ceil(S.steady) : S.labT > 0 ? "Lab " + Math.ceil(S.labT) : "Lab ready") + '</span><span class="h grn">Q ' + A.stats().right + '/' + A.stats().asked + '</span>');
}
A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
newSpot(); readyBall();
shell.start(update);
