/* Retro Lanes 3D: Latent Print Lanes. N64/PS1 style ten-pin bowling in a crime-lab bowling alley, 5 frames. v2: pin physics fixes, 5th-frame spare bonus, particles, forensic set dressing. A timed academic question before a roll can power up the throw. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, Particles, labelTexture, evidenceMarker, sceneTape, blobShadow } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic;
const stage = shell.stage;

scene.background = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#141c30"; c.fillRect(0, 0, w, h); c.fillStyle = "#1d2942"; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3); dither(c, w, h, 12); });
scene.fog = new THREE.Fog(0x141c30, 30, 70);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a2a20, 1.0));
const lamp = new THREE.DirectionalLight(0xffffff, 1.0); lamp.position.set(2, 12, 6); scene.add(lamp);

const laneTex = canvasTexture(64, 64, (c, w, h) => {
  for (let x = 0; x < w; x += 4) { c.fillStyle = (x / 4) % 2 ? "#d9b27a" : "#cfa672"; c.fillRect(x, 0, 4, h); }
  c.fillStyle = "#7a4a28"; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h);
  c.fillStyle = "#5a3418"; for (let i = 0; i < 7; i++) { const x = 8 + i * 8; c.beginPath(); c.moveTo(x, 50); c.lineTo(x + 2, 44); c.lineTo(x + 4, 50); c.fill(); }
  dither(c, w, h, 10);
}, [1, 6]);
const lane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 20), new THREE.MeshLambertMaterial({ map: laneTex }));
lane.rotation.x = -Math.PI / 2; lane.position.z = -8.5; scene.add(lane);
for (const sx of [-1, 1]) {
  const gut = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 20), new THREE.MeshLambertMaterial({ color: 0x3a3f52 })); gut.position.set(sx * 0.95, -0.05, -8.5); scene.add(gut);
  const nl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 20), new THREE.MeshLambertMaterial({ map: laneTex })); nl.rotation.x = -Math.PI / 2; nl.position.set(sx * 2.2, 0, -8.5); scene.add(nl);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 24), new THREE.MeshLambertMaterial({ color: 0x23304d })); wall.position.set(sx * 3.3, 1.5, -8); scene.add(wall);
}
const approach = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4), new THREE.MeshLambertMaterial({ color: 0xb98a55 })); approach.rotation.x = -Math.PI / 2; approach.position.z = 3.5; scene.add(approach);
const pit = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.2, 1.6), new THREE.MeshLambertMaterial({ color: 0x0a0f1a })); pit.position.set(0, -0.6, -19.2); scene.add(pit);
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3), new THREE.MeshLambertMaterial({ color: 0x1b2740 })); backWall.position.set(0, 1.5, -20); scene.add(backWall);
const maskTex = canvasTexture(256, 56, (c, w, h) => { c.fillStyle = "#0f2a44"; c.fillRect(0, 0, w, h); c.strokeStyle = "#7ec8e3"; c.lineWidth = 2; for (let r = 4; r < 24; r += 4) { c.beginPath(); c.ellipse(28, 28, r, r * 1.3, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(228, 28, r, r * 1.3, 0, 0, 7); c.stroke(); } c.fillStyle = "#ffffff"; c.font = "bold 20px monospace"; c.textAlign = "center"; c.fillText("LATENT PRINT LANES", 128, 34); c.fillStyle = "#f27a1a"; c.fillRect(0, h - 5, w, 5); });
const mask = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.4), new THREE.MeshLambertMaterial({ map: maskTex })); mask.position.set(0, 1.4, -19.4); scene.add(mask);

/* pins: triangle, head pin at z = -17 */
const PIN_SPOTS = [];
for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) PIN_SPOTS.push([(k - r / 2) * 0.305, -17 - r * 0.264]);
const pinTex = canvasTexture(16, 32, (c, w, h) => { c.fillStyle = "#f6f6f6"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff4d6d"; c.fillRect(0, 9, w, 2); c.fillRect(0, 13, w, 2); });
function makePin() {
  const pts = [[0, 0], [0.06, 0], [0.07, 0.08], [0.05, 0.2], [0.035, 0.28], [0.045, 0.34], [0.03, 0.38], [0, 0.39]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), new THREE.MeshLambertMaterial({ map: pinTex, flatShading: true }));
  return m;
}
const pins = PIN_SPOTS.map(([x, z]) => { const p = makePin(); p.position.set(x, 0, z); scene.add(p); p.userData = { up: true, vx: 0, vz: 0, spin: 0, x0: x, z0: z }; return p; });

const ballTex = canvasTexture(64, 64, (c, w, h) => { c.fillStyle = "#1f5a8c"; c.fillRect(0, 0, w, h); c.strokeStyle = "#7ec8e3"; c.lineWidth = 1.5; for (let r = 3; r < 30; r += 3.2) { c.beginPath(); c.ellipse(32, 34, r, r * 1.25, 0, Math.PI * 0.05, Math.PI * 1.95); c.stroke(); } c.fillStyle = "#0b1220"; [[28, 14], [36, 14], [32, 22]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }); dither(c, w, h, 10); });
const _unusedBallTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#2f6fa8"; c.fillRect(0, 0, w, h); c.fillStyle = "#7ec8e3"; for (let i = 0; i < 40; i++) c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 2, 2); c.fillStyle = "#0b1220"; [[12, 12], [18, 12], [15, 18]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }); });
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.108 * 1.6, 14, 10), new THREE.MeshLambertMaterial({ map: ballTex })); scene.add(ball);

const parts = new Particles(scene, 300, 0.07);
const ballShadow = blobShadow(0.2, 0.35); scene.add(ballShadow);
for (let i = 0; i < 6; i++) { const m = evidenceMarker(i + 1, i % 2 ? "#7EC8E3" : "#F27A1A"); m.position.set((i % 2 ? 1 : -1) * 2.95, 0, -2 - i * 3); m.rotation.y = (i % 2 ? -1 : 1) * Math.PI / 2; scene.add(m); }
for (const sx of [-1, 1]) { const tp = sx < 0 ? sceneTape({ x: sx * 3.18, z: 2 }, { x: sx * 3.18, z: -19 }, 1.9) : sceneTape({ x: sx * 3.18, z: -19 }, { x: sx * 3.18, z: 2 }, 1.9); scene.add(tp); }
for (let i = 0; i < 5; i++) { const lt = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: 0xdfefff })); lt.position.set(0, 3.0, 2 - i * 5); scene.add(lt); }
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 26), new THREE.MeshLambertMaterial({ color: 0x0f1626 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.05, -8); scene.add(ceil);
const bowler = new THREE.Group();
{
  const shirt = new THREE.MeshLambertMaterial({ color: 0xf27a1a, flatShading: true }), skin = new THREE.MeshLambertMaterial({ color: 0xd9a37a, flatShading: true });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.7, 6), shirt); t.position.y = 1.05; bowler.add(t);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), skin); h.position.y = 1.6; bowler.add(h);
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.7, 5), new THREE.MeshLambertMaterial({ color: 0x1d2942 })); l.position.set(sx * 0.12, 0.35, 0); bowler.add(l); }
  /* v3 detail: arms, hands, neck, hair, two-tone bowling shoes, collar stripe, a ball in hand */
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1f2b, flatShading: true }), white = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 5), skin); neck.position.y = 1.43; bowler.add(neck);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), dark); hair.position.y = 1.62; bowler.add(hair);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.08, 6), white); stripe.position.y = 1.2; bowler.add(stripe);
  for (const sx of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.62, 5), skin); a.position.set(sx * 0.3, 1.02, 0); a.rotation.z = sx * 0.12; bowler.add(a);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.3), sx < 0 ? new THREE.MeshLambertMaterial({ color: 0xff4d6d }) : white); shoe.position.set(sx * 0.12, 0.04, -0.05); bowler.add(shoe);
  }
  const held = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshLambertMaterial({ color: 0x7ec8e3, flatShading: true })); held.position.set(0.34, 0.68, -0.05);
  bowler.userData.held = null; // the lane ball is the visible ball
}
scene.add(bowler);

const meter = document.createElement("div");
meter.style.cssText = "position:absolute;right:10px;top:44px;width:18px;height:38%;background:rgba(8,16,29,.75);border:2px solid #fff;border-radius:6px;overflow:hidden;display:none";
meter.innerHTML = '<i style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#4ADE80,#7EC8E3)"></i>';
stage.appendChild(meter);

const FRAMES = 5;
const ARC = window.TFRArcade;
/* stage: power meter speed and lane oil drift (m/s^2 sideways); difficulty scales both */
const STAGE_P = [{ meter: 1.0, oil: 0 }, { meter: 1.35, oil: 0.35 }, { meter: 1.7, oil: 0.6 }];
const DIFF_M = { easy: 0.8, normal: 1, hard: 1.2 };
function SP() { return STAGE_P[((ARC && ARC.stage) || 1) - 1]; }
function dm() { return DIFF_M[ARC ? ARC.diff() : "normal"] || 1; }
const S = { mode: "title", phase: "aim", frame: 1, roll: 1, rolls: [], aimX: 0, angle: 0, power: 0, dir: 1, charged: false, bp: new THREE.Vector3(), bv: new THREE.Vector3(), hook: 0, gutter: false, timer: 0, knockedThis: 0, score: 0 };
window.TFRGame = S;

function standing() { return pins.filter((p) => p.userData.up).length; }
function resetPins(all) { pins.forEach((p) => { if (all || !p.userData.up) { if (all) p.userData.up = true; } if (p.userData.up) { p.position.set(p.userData.x0, 0, p.userData.z0); p.rotation.set(0, 0, 0); p.visible = true; } else p.visible = false; }); if (all) pins.forEach((p) => { p.userData.up = true; p.visible = true; p.userData.tried = null; }); }
function placeBall() {
  S.bp.set(S.aimX, 0.17, 1.0); ball.position.copy(S.bp); ball.visible = true;
  bowler.position.set(S.aimX + 0.85, 0, 1.7); bowler.rotation.y = Math.PI;
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  S.rolls = []; S.spareBonus = false; S.bonusLeft = 0; S.frame = 1; S.roll = 1; S.score = 0; S.aimX = 0; S.angle = 0; S.charged = false; S.mode = "play"; S.phase = "aim";
  resetPins(true); placeBall(); shell.clearPressed();
  shell.banner("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : "") + (SP().oil ? " (oily lane)" : ""), 1300, "#7EC8E3");
}
function bowlingScore(rolls) {
  let s = 0, i = 0;
  for (let f = 0; f < FRAMES; f++) {
    if (rolls[i] === 10) { s += 10 + (rolls[i + 1] || 0) + (rolls[i + 2] || 0); i += 1; }
    else if ((rolls[i] || 0) + (rolls[i + 1] || 0) === 10) { s += 10 + (rolls[i + 2] || 0); i += 2; }
    else { s += (rolls[i] || 0) + (rolls[i + 1] || 0); i += 2; }
  }
  return s;
}
function endGame() {
  S.mode = "over"; meter.style.display = "none";
  const bs = bowlingScore(S.rolls), st = A.stats();
  S.score = bs * 10 + st.right * 25;
  const b = saveBest("lanes", S.score);
  document.getElementById("end-card").innerHTML = '<h2>Game over</h2><p>Bowling score: <b>' + bs + '</b> over ' + FRAMES + ' frames</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}

let asking = false;
async function askPower() {
  if (asking) return; asking = true;
  const r = await A.ask(stage, { seconds: 15, moment: "Dust for prints: answer correctly for a power ball", reward: "Print lifted. Power ball ready.", miss: "No print lifted. Normal roll only." });
  asking = false;
  if (r.correct) { S.charged = true; shell.banner("Power ball ready", 900, "#4ADE80"); } else S.charged = false;
  shell.clearPressed();
}

function throwBall(p) {
  const speed = 9 + p * 7 + (S.charged ? 3 : 0);
  if (S.charged) { S.charged = false; shell.banner("Power ball", 700, "#F27A1A"); }
  S.bv.set(Math.sin(S.angle) * speed, 0, -Math.cos(S.angle) * speed);
  S.hook = (Math.random() < 0.5 ? -1 : 1) * SP().oil * dm() * rand(0.5, 1); S.pinSfx = false;
  shell.sfx("whoosh"); if (bowler.userData.held) bowler.userData.held.visible = false;
  S.gutter = false; S.phase = "roll"; S.knockedThis = standing(); meter.style.display = "none";
}
function resolveRoll() {
  const knocked = S.knockedThis - standing();
  S.rolls.push(knocked);
  const strike = S.roll === 1 && knocked === 10;
  if (bowler.userData.held) bowler.userData.held.visible = true;
  if (strike) { shell.flash("#4ADE80", 0.3); shell.shake(0.4); setTimeout(() => shell.sfx("win"), 200); }
  shell.banner(S.gutter ? "Gutter ball" : strike ? "Strike!" : knocked === 0 ? "No pins" : knocked + (knocked === 1 ? " pin" : " pins"), 1200, strike ? "#4ADE80" : "#7EC8E3");
  const last = S.frame === FRAMES;
  if (S.roll === 1) {
    if (strike) { if (last) { S.roll = 2; resetPins(true); S.bonusLeft = 2; } else { S.frame++; resetPins(true); } }
    else { S.roll = 2; pins.forEach((p) => { if (!p.userData.up) p.visible = false; }); }
  } else {
    if (last && S.bonusLeft) { S.bonusLeft--; if (standing() === 0) resetPins(true); if (S.bonusLeft <= 0) { S.phase = "done"; S.timer = 1.4; return; } }
    else {
      const fr = S.rolls.slice(-2); 
      if (last && !S.spareBonus && fr[0] + fr[1] === 10) { S.spareBonus = true; S.bonusLeft = 1; S.roll = 3; resetPins(true); shell.banner("Spare: bonus roll", 1200, "#4ADE80"); S.phase = "aim"; placeBall(); return; }
      if (S.frame >= FRAMES) { S.phase = "done"; S.timer = 1.4; return; } S.frame++; S.roll = 1; resetPins(true); }
  }
  S.phase = "aim"; placeBall();
  cam.position.set(0, 2.2, 5.2);
}

function updatePins(dt) {
  for (const p of pins) {
    const u = p.userData;
    if (u.up) {
      const d = Math.hypot(ball.position.x - p.position.x, ball.position.z - p.position.z);
      if (S.phase === "roll" && d < 0.25 && !S.gutter) {
        if (!S.pinSfx) { S.pinSfx = true; shell.sfx("pins"); shell.shake(0.25); }
        u.up = false; const off = p.position.x - ball.position.x; u.vx = off * 9 + S.bv.x * 0.3 + rand(-0.6, 0.6); u.vz = -Math.abs(S.bv.z) * rand(0.18, 0.32); u.spin = rand(-6, 6); u.fall = 0;
        S.bv.x -= off * 3.2; S.bv.z *= 0.92;
        parts.burst(new THREE.Vector3(p.position.x, 0.3, p.position.z), 10, Math.random() < 0.5 ? 0xffffff : 0xff4d6d, 2.2, 6, 0.6);
      }
    } else if (p.visible) {
      p.position.x += u.vx * dt; p.position.z += u.vz * dt;
      u.fall = Math.min(1, (u.fall || 0) + dt * 4);
      p.rotation.x = -u.fall * Math.PI / 2; p.rotation.y += u.spin * dt; u.spin *= Math.pow(0.15, dt);
      p.position.y = 0.06 * u.fall;
      p.position.x = clamp(p.position.x, -0.95, 0.95);
      u.vx *= Math.pow(0.3, dt); u.vz *= Math.pow(0.4, dt);
      // knock neighbors
      for (const q of pins) if (q !== p && q.userData.up && Math.hypot(u.vx, u.vz) > 1.1 && Math.hypot(q.position.x - p.position.x, q.position.z - p.position.z) < 0.26 && !(u.tried || (u.tried = new Set())).has(q) && (u.tried.add(q), Math.random() < 0.5)) { q.userData.up = false; q.userData.vx = (q.position.x - p.position.x) * 5; q.userData.vz = -2 - Math.random() * 2; q.userData.spin = rand(-6, 6); }
      if (p.position.z < -19) p.visible = false;
    }
  }
}

function update(dt) {
  const t = performance.now() / 1000;
  parts.update(dt); ballShadow.visible = ball.visible; ballShadow.position.set(ball.position.x, 0.012, ball.position.z);
  if (S.mode === "title" || S.mode === "over") {
    if (S.mode === "title") { resetIdle(); }
    cam.position.set(Math.sin(t * 0.25) * 1.6, 2.6, 5.5); cam.lookAt(0, 0.4, -12);
  } else {
    if (S.phase === "aim" || S.phase === "power") {
      if (S.phase === "aim") {
        const mv = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
        S.aimX = clamp(S.aimX + mv * 0.9 * dt, -0.65, 0.65);
        const an = (shell.down("ArrowUp", "w") ? 1 : 0) - (shell.down("ArrowDown", "s") ? 1 : 0);
        S.angle = clamp(S.angle + an * 0.12 * dt * -1 * -1 * (an ? 1 : 0) * 0 + 0, -0.12, 0.12);
        if (shell.hit("ArrowUp", "w")) S.angle = clamp(S.angle - 0.015, -0.12, 0.12);
        if (shell.hit("ArrowDown", "s")) S.angle = clamp(S.angle + 0.015, -0.12, 0.12);
      }
      if (shell.hit("k", "x", "Shift")) askPower();
      if (S.phase === "aim" && shell.hit(" ", "Enter", "j")) { S.phase = "power"; S.power = 0; S.dir = 1; meter.style.display = "block"; }
      else if (S.phase === "power") {
        S.power += S.dir * dt * 1.2 * SP().meter * dm(); if (S.power >= 1) { S.power = 1; S.dir = -1; } if (S.power <= 0) { S.power = 0; S.dir = 1; }
        meter.firstChild.style.height = (S.power * 100) + "%";
        if (shell.hit(" ", "Enter", "j")) throwBall(S.power);
      }
      placeBall();
      cam.position.lerp(new THREE.Vector3(S.aimX * 0.6, 2.0, 4.8), 1 - Math.pow(0.001, dt));
      cam.lookAt(S.aimX + Math.sin(S.angle) * 10, 0.3, -12);
    } else if (S.phase === "roll") {
      if (!S.gutter && S.bp.z > -16) S.bv.x += (S.hook || 0) * dt;
      S.bp.addScaledVector(S.bv, dt);
      if (Math.abs(S.bp.x) > 0.8) S.gutter = true;
      if (S.gutter) { S.bp.x = Math.sign(S.bp.x) * 0.95; S.bp.y = 0.08; }
      ball.position.copy(S.bp); ball.rotation.x -= dt * 20;
      if (!S.gutter) updatePins(dt);
      cam.position.lerp(new THREE.Vector3(S.bp.x * 0.5, 2.3, Math.max(S.bp.z + 4.5, -12)), 1 - Math.pow(0.02, dt));
      cam.lookAt(0, 0.3, -17);
      if (S.bp.z < -19.3) { S.phase = "settle"; S.timer = 1.3; ball.visible = false; }
    } else if (S.phase === "settle") {
      updatePins(dt); S.timer -= dt;
      cam.position.lerp(new THREE.Vector3(0, 1.6, -12.5), 1 - Math.pow(0.02, dt)); cam.lookAt(0, 0.3, -17.5);
      if (S.timer <= 0) resolveRoll();
    } else if (S.phase === "done") { S.timer -= dt; if (S.timer <= 0) endGame(); }
  }
  const qs = A.stats();
  shell.setHud('<span class="h sky">Frame ' + S.frame + '/' + FRAMES + '</span><span class="h">Roll ' + S.roll + '</span><span class="h org">Pins ' + bowlingScore(S.rolls) + '</span><span class="h grn">Q ' + qs.right + '/' + qs.asked + '</span>' + (S.charged ? '<span class="h org">Power ready</span>' : ''));
}
let idleDone = false;
function resetIdle() { if (!idleDone) { idleDone = true; resetPins(true); S.bp.set(0, 0.17, 1.0); ball.position.copy(S.bp); bowler.position.set(0.55, 0, 2.0); bowler.rotation.y = Math.PI; } }

A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
shell.start(update);
