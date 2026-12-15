/* Retro Volley 3D: Crime Lab League. N64/PS1 style 3D beach volleyball between two crime-lab teams. v2: fixed touch counting (rallies no longer end on a false four-touch fault, the player can hit their own set), sky dome, particles, banners with timed academic questions that power the spike. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, skyDome, Particles, labelTexture, evidenceMarker } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic;
const stage = shell.stage;

/* ---------- look ---------- */
const sky = skyDome(scene, { top: "#123f6b", mid: "#4f9fcb", horizon: "#cfeaf6", bottom: "#2b7fb0", clouds: 12, radius: 300 });
cam.far = 700; cam.updateProjectionMatrix();
const parts = new Particles(scene, 300, 0.12);
scene.fog = new THREE.Fog(0x9fd0e6, 40, 160);
scene.add(new THREE.HemisphereLight(0xdff2ff, 0x6b5a48, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(6, 14, 8); scene.add(sun);

const sandTex = canvasTexture(64, 64, (c, w, h) => {
  c.fillStyle = "#d9b98a"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) { c.fillStyle = Math.random() < 0.5 ? "#c9a574" : "#e8cda2"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); }
  c.strokeStyle = "#f4ead8"; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8);
  c.fillStyle = "#f4ead8"; c.fillRect(4, h / 2 - 1, w - 8, 2);
  dither(c, w, h, 14);
});
const court = new THREE.Mesh(new THREE.PlaneGeometry(12, 20), new THREE.MeshLambertMaterial({ map: sandTex }));
court.rotation.x = -Math.PI / 2; scene.add(court);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0xc7a878 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), new THREE.MeshLambertMaterial({ color: 0x2b7fb0 }));
sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.01, -80); scene.add(sea);

const standMat = new THREE.MeshLambertMaterial({ color: 0x3b4a66 });
for (const sx of [-1, 1]) {
  const st = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 22), standMat); st.position.set(sx * 9.5, 1.1, 0); scene.add(st);
  const cols = [0x7ec8e3, 0xf27a1a, 0xff4d6d, 0xffffff, 0x4ade80];
  for (let i = 0; i < 40; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), new THREE.MeshLambertMaterial({ color: cols[i % cols.length] }));
    p.position.set(sx * (8.6 + (i % 3) * 0.9), 2.5, -10 + Math.floor(i / 3) * 1.5); scene.add(p);
  }
}
for (let i = 0; i < 7; i++) {
  const palm = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 5, 5), new THREE.MeshLambertMaterial({ color: 0x7a5230 })); trunk.position.y = 2.5; palm.add(trunk);
  for (let k = 0; k < 5; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 4), new THREE.MeshLambertMaterial({ color: 0x2f8f4e })); lf.position.set(Math.cos(k * 1.26) * 0.9, 5, Math.sin(k * 1.26) * 0.9); lf.rotation.z = Math.cos(k * 1.26) * 1.2; lf.rotation.x = -Math.sin(k * 1.26) * 1.2; palm.add(lf); }
  palm.position.set(-22 + i * 7, 0, -24 - (i % 2) * 3); scene.add(palm);
}

const netTex = canvasTexture(32, 8, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 1; for (let x = 0; x <= w; x += 3) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping; netTex.repeat.set(6, 1);
const net = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1.0), new THREE.MeshLambertMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2 }));
net.position.set(0, 2.0, 0); scene.add(net);
const tape = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.08, 0.06), new THREE.MeshLambertMaterial({ color: 0xffffff })); tape.position.set(0, 2.5, 0); scene.add(tape);
for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), new THREE.MeshLambertMaterial({ color: 0x22304a })); post.position.set(sx * 5.3, 1.4, 0); scene.add(post); }
const NET_TOP = 2.5;
for (const sx of [-1, 1]) { const bn = new THREE.Mesh(new THREE.PlaneGeometry(20, 1.1), new THREE.MeshBasicMaterial({ map: labelTexture("CRIME LAB LEAGUE  SKY LAB vs ORANGE LAB", sx < 0 ? "#7EC8E3" : "#F27A1A", "#0b1220", 512, 28), side: THREE.DoubleSide })); bn.position.set(sx * 8.0, 0.7, 0); bn.rotation.y = Math.PI / 2; scene.add(bn); }
[[-6.6, 7], [6.6, -7], [-6.6, -3], [6.6, 3]].forEach(([x, z], k) => { const m = evidenceMarker(k + 1, k % 2 ? "#7EC8E3" : "#F27A1A"); m.scale.setScalar(1.4); m.position.set(x, 0, z); m.rotation.y = Math.PI / 2; scene.add(m); });

function athlete(shirt, shorts, skin) {
  const g = new THREE.Group();
  const mShirt = new THREE.MeshLambertMaterial({ color: shirt, flatShading: true });
  const mSkin = new THREE.MeshLambertMaterial({ color: skin, flatShading: true });
  const mShorts = new THREE.MeshLambertMaterial({ color: shorts, flatShading: true });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.75, 6), mShirt); torso.position.y = 1.15; g.add(torso);
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.28, 6), mShorts); hips.position.y = 0.68; g.add(hips);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), mSkin); head.position.y = 1.78; g.add(head);
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.6, 5), mSkin); leg.position.set(sx * 0.15, 0.3, 0); g.add(leg); legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(sx * 0.38, 1.45, 0);
    const am = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.7, 5), mSkin); am.position.y = -0.35; arm.add(am); arm.rotation.z = sx * 0.35; g.add(arm); arms.push(arm);
  }
  /* v3 detail: neck, headband, hair, shoes, knee pads, jersey number panel, hands */
  const mDark = new THREE.MeshLambertMaterial({ color: 0x1a1f2b, flatShading: true });
  const mWhite = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 5), mSkin); neck.position.y = 1.58; g.add(neck);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), mDark); hair.position.y = 1.8; g.add(hair);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 8), mWhite); band.position.y = 1.83; g.add(band);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.3), new THREE.MeshBasicMaterial({ map: labelTexture(shirt === 0x7ec8e3 ? "1" : "2", "#ffffff", "#0b1220", 32, 32) }));
  panel.position.set(0, 1.18, 0.33); g.add(panel);
  legs.forEach((leg, i) => {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), mWhite); shoe.position.set(0, -0.32, 0.06); leg.add(shoe);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 6), mDark); pad.position.set(0, 0.02, 0); leg.add(pad);
  });
  arms.forEach((arm) => { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), mSkin); hand.position.y = -0.72; arm.add(hand); });
  g.userData = { arms, legs };
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; g.add(shadow);
  return g;
}
const me = athlete(0x7ec8e3, 0x0f2a44, 0xd9a37a); scene.add(me);
const cpu = athlete(0xf27a1a, 0x3a1d08, 0x8d5a3b); cpu.rotation.y = Math.PI; scene.add(cpu);
const meP = me.position, cpuP = cpu.position;

const ballTex = canvasTexture(64, 32, (c, w, h) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = "#f27a1a"; c.fillRect(0, 0, w, 7); c.fillStyle = "#7ec8e3"; c.fillRect(0, h - 7, w, 7); c.strokeStyle = "#2a3a5a"; c.lineWidth = 1; for (let r = 2; r < 10; r += 2) { c.beginPath(); c.ellipse(32, 16, r * 1.3, r, 0, 0.2, 6.0); c.stroke(); } });
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), new THREE.MeshLambertMaterial({ map: ballTex })); scene.add(ball);
const bshadow = new THREE.Mesh(new THREE.CircleGeometry(0.26, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 })); bshadow.rotation.x = -Math.PI / 2; scene.add(bshadow);
const marker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 14), new THREE.MeshBasicMaterial({ color: 0x7ec8e3, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
marker.rotation.x = -Math.PI / 2; marker.position.y = 0.02; scene.add(marker);

/* ---------- state ---------- */
const G = 14;
const ARC = window.TFRArcade;
const STAGE_P = [{ to: 5, cpu: 0.8, spike: 0.35, cool: 0.45 }, { to: 7, cpu: 1.0, spike: 0.55, cool: 0.35 }, { to: 9, cpu: 1.12, spike: 0.7, cool: 0.28 }];
const DIFF_C = { easy: 0.86, normal: 1, hard: 1.12 };
function SP() { return STAGE_P[((ARC && ARC.stage) || 1) - 1]; }
function cpuMul() { return SP().cpu * (DIFF_C[ARC ? ARC.diff() : "normal"] || 1); }
const S = { mode: "title", meScore: 0, cpuScore: 0, score: 0, server: "me", bp: new THREE.Vector3(0, 1.5, 2), bv: new THREE.Vector3(), side: "", touches: 0, land: new THREE.Vector3(), power: false, charged: false, pause: 0, netDrop: false };
window.TFRGame = S;
function resetPositions() { meP.set(0, 0, 6); cpuP.set(0, 0, -6); }

function launch(to, apex, by) {
  const p = S.bp, dx = to.x - p.x, dz = to.z - p.z;
  const peak = Math.max(p.y, to.y) + apex;
  const vy = Math.sqrt(2 * G * Math.max(0.2, peak - p.y));
  const T = vy / G + Math.sqrt(2 * Math.max(0.05, peak - to.y)) / G;
  S.bv.set(dx / T, vy, dz / T);
  S.touches = by === S.side ? S.touches + 1 : 1; S.side = by;
  parts.burst(S.bp, 10, by === "me" ? 0x7ec8e3 : 0xf27a1a, 3, 8, 0.5);
  shell.sfx(apex < 1 ? "hit" : "bounce"); if (apex < 1) shell.shake(0.2);
}
function serve() {
  S.touches = 0; S.side = ""; S.netDrop = false;
  if (S.server === "me") { S.bp.set(meP.x, 1.8, meP.z + 0.3); launch(new THREE.Vector3(rand(-3.5, 3.5), 0.24, rand(-8, -3.5)), 3.2, "me"); }
  else { S.bp.set(cpuP.x, 1.8, cpuP.z - 0.3); launch(new THREE.Vector3(rand(-3.5, 3.5), 0.24, rand(3.5, 8)), 3.2, "cpu"); }
  S.mode = "play"; predict();
}
function resetSoft() { S.bp.set(0, 1.5, S.server === "me" ? 9.2 : -9.2); S.bv.set(0, 0, 0); ball.position.copy(S.bp); }
function point(winner, why) {
  if (S.mode !== "play") return;
  if (winner === "me") { S.meScore++; S.score += 100; S.server = "me"; } else { S.cpuScore++; S.server = "cpu"; }
  shell.banner((winner === "me" ? "Point, Sky Lab" : "Point, Orange Lab") + (why ? ": " + why : ""), 1400, winner === "me" ? "#7EC8E3" : "#F27A1A");
  shell.sfx(winner === "me" ? "score" : "wrong"); if (winner !== "me") shell.shake(0.3);
  if (S.meScore >= SP().to || S.cpuScore >= SP().to) { endGame(); return; }
  S.mode = "between"; S.pause = 1.5; resetSoft(); resetPositions();
}
function endGame() {
  S.mode = "over";
  const won = S.meScore > S.cpuScore, st = A.stats();
  S.score += st.right * 50 + (won ? 500 : 0);
  const b = saveBest("volley", S.score);
  document.getElementById("end-card").innerHTML = '<h2>' + (won ? "Sky Lab wins the match" : "Orange Lab wins the match") + '</h2>' +
    '<p>Stage ' + ((ARC && ARC.stage) || 1) + ', first to ' + SP().to + '. Final score: Sky ' + S.meScore + ', Orange ' + S.cpuScore + '</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p>' +
    '<button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startMatch;
}
function startMatch() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  S.meScore = 0; S.cpuScore = 0; S.score = 0; S.server = "me"; S.power = false; S.charged = false;
  resetPositions(); S.mode = "between"; S.pause = 1.0; resetSoft(); shell.clearPressed();
  shell.banner("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : "") + ", first to " + SP().to, 1600, "#7EC8E3");
}

let asking = false;
async function askPower() {
  if (asking) return; asking = true;
  const r = await A.ask(stage, { seconds: 15, moment: "Lab analysis: answer correctly to charge your power spike", reward: "Sample analyzed. Spike charged.", miss: "The spike is not charged." });
  asking = false;
  if (r.correct) { S.charged = true; S.score += 25; shell.banner("Spike charged", 900, "#4ADE80"); } else S.charged = false;
  shell.clearPressed();
}

function predict() {
  const p = S.bp.clone(), v = S.bv.clone(), dt = 1 / 60;
  for (let i = 0; i < 600; i++) {
    v.y -= G * dt; p.addScaledVector(v, dt);
    if (p.y <= 0.24) break;
  }
  S.land.copy(p);
}

function movePlayer(dt) {
  let dx = 0, dz = 0;
  if (shell.down("ArrowLeft", "a")) dx -= 1;
  if (shell.down("ArrowRight", "d")) dx += 1;
  if (shell.down("ArrowUp", "w")) dz -= 1;
  if (shell.down("ArrowDown", "s")) dz += 1;
  const sp = 6.5;
  meP.x = clamp(meP.x + dx * sp * dt, -5.6, 5.6);
  meP.z = clamp(meP.z + dz * sp * dt, 0.7, 9.6);
  const swing = Math.sin(performance.now() / 90) * (dx || dz ? 0.5 : 0);
  me.userData.legs[0].rotation.x = swing; me.userData.legs[1].rotation.x = -swing;
}
function cpuMove(dt) {
  let tx = 0, tz = -6;
  if (S.land.z < 0 && !(S.side === "cpu" && S.touches >= 2)) { tx = S.land.x; tz = clamp(S.land.z, -9.4, -0.8); }
  const sp = 4.3 * cpuMul(), ddx = tx - cpuP.x, ddz = tz - cpuP.z, d = Math.hypot(ddx, ddz);
  if (d > 0.05) { const m = Math.min(d, sp * dt); cpuP.x += ddx / d * m; cpuP.z += ddz / d * m; }
}
function swingArms(p) { const arms = p.userData.arms; arms.forEach((a) => { a.rotation.x = -2.6; }); setTimeout(() => arms.forEach((a) => { a.rotation.x = 0; }), 300); }

function playerHit() {
  if (S.mode !== "play") return;
  if (S.side === "me" && (S.touches >= 2 || S.bv.y > 0)) return;
  const d = Math.hypot(S.bp.x - meP.x, S.bp.z - meP.z);
  if (d > 1.8 || S.bp.y > 3.8 || S.bp.z < 0.3) return;
  swingArms(me);
  const spike = S.power && S.bp.y > 1.8;
  if (spike) {
    const aimX = clamp(-meP.x * 0.8 + rand(-1.5, 1.5), -4.5, 4.5);
    if (S.charged) { launch(new THREE.Vector3(aimX, 0.24, rand(-9, -6.5)), 0.3, "me"); S.bv.multiplyScalar(1.25); S.charged = false; S.score += 50; shell.banner("Power spike", 700, "#F27A1A"); shell.flash("#F27A1A", 0.3); shell.shake(0.45); }
    else launch(new THREE.Vector3(aimX, 0.24, rand(-7.5, -3.5)), 0.8, "me");
    S.power = false;
  } else if (S.side === "me") {
    if (S.bp.y > 2.0) launch(new THREE.Vector3(clamp(-meP.x * 0.6 + rand(-2, 2), -4.5, 4.5), 0.24, rand(-8, -4)), 0.9, "me");
    else launch(new THREE.Vector3(rand(-4, 4), 0.24, rand(-8, -3)), 2.6, "me");
  } else {
    launch(new THREE.Vector3(clamp(meP.x, -4, 4), 2.3, clamp(meP.z - 0.8, 1.6, 4.5)), 2.0, "me");
    shell.banner("Set: hit again to attack", 700, "#7EC8E3");
  }
  predict();
}
function cpuHit() {
  if (S.bp.z > -0.3) return;
  if (S.side === "cpu" && (S.touches >= 2 || S.bv.y > 0)) return;
  if (S.cpuCool > 0) return;
  const d = Math.hypot(S.bp.x - cpuP.x, S.bp.z - cpuP.z);
  if (d > 1.6 || S.bp.y > 3.6 || S.bp.y < 0.3 || S.bv.y > 0) return;
  swingArms(cpu);
  S.cpuCool = SP().cool;
  const second = S.side === "cpu";
  const spike = second ? Math.random() < SP().spike : false;
  if (second || spike) launch(new THREE.Vector3(rand(-4.5, 4.5), 0.24, spike ? rand(6.5, 9) : rand(3, 8)), spike ? 0.6 : 2.4, "cpu");
  else launch(new THREE.Vector3(clamp(cpuP.x + rand(-1, 1), -3, 3), 2.3, -2.2), 2.0, "cpu");
  predict();
}

function updateBall(dt) {
  const steps = 3, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const pz = S.bp.z;
    S.bv.y -= G * h; S.bp.addScaledVector(S.bv, h);
    if ((pz > 0) !== (S.bp.z > 0) && Math.abs(S.bp.x) < 5.3 && S.bp.y < NET_TOP + 0.1) {
      S.bp.z = pz > 0 ? 0.3 : -0.3; S.bv.set(S.bv.x * 0.2, Math.min(S.bv.y, 0) * 0.3, 0); S.netDrop = true;
    }
    S.bp.x = clamp(S.bp.x, -30, 30);
    if (S.bp.y <= 0.24) {
      S.bp.y = 0.24;
      const hitter = S.side;
      if (S.netDrop) { S.netDrop = false; point(hitter === "me" ? "cpu" : "me", "into the net"); return; }
      const inCourt = Math.abs(S.bp.x) <= 6 && Math.abs(S.bp.z) <= 10;
      if (!inCourt) { point(hitter === "me" ? "cpu" : "me", "out of bounds"); return; }
      point(S.bp.z > 0 ? "cpu" : "me", "ball down"); return;
    }
  }
  ball.position.copy(S.bp); ball.rotation.x += dt * 4;
  bshadow.position.set(S.bp.x, 0.015, S.bp.z);
  bshadow.scale.setScalar(clamp(1 - S.bp.y * 0.06, 0.4, 1));
}

function update(dt) {
  const t = performance.now() / 1000;
  parts.update(dt); S.cpuCool = Math.max(0, (S.cpuCool || 0) - dt);
  if (S.mode === "title" || S.mode === "over") {
    ball.position.set(Math.sin(t * 0.7) * 1.5, 1.2 + Math.abs(Math.sin(t * 2)) * 1.5, 2); bshadow.position.set(ball.position.x, 0.015, 2);
    marker.visible = false;
    cam.position.set(Math.sin(t * 0.2) * 6, 6, 15); cam.lookAt(0, 1.5, 0);
  } else {
    movePlayer(dt);
    if (S.mode === "between") { S.pause -= dt; if (S.pause <= 0) serve(); }
    if (S.mode === "play") {
      if (shell.hit("Shift", "k", "x")) { S.power = true; askPower(); }
      if (shell.hit(" ", "j", "Enter")) playerHit();
      cpuMove(dt); cpuHit();
      updateBall(dt);
    }
    marker.visible = S.mode === "play" && S.land.z > 0 && !(S.side === "me" && S.touches >= 2);
    marker.position.set(S.land.x, 0.02, S.land.z);
    cam.position.lerp(new THREE.Vector3(meP.x * 0.35, 6.2, 15.5), 1 - Math.pow(0.002, dt));
    cam.lookAt(meP.x * 0.2, 1.4, -1);
  }
  const qs = A.stats();
  shell.setHud('<span class="h sky">Sky ' + S.meScore + '</span><span class="h org">Orange ' + S.cpuScore + '</span><span class="h">Score ' + S.score + '</span><span class="h grn">Q ' + qs.right + '/' + qs.asked + '</span>' + (S.power ? '<span class="h org">Spike ' + (S.charged ? "charged" : "armed") + '</span>' : ''));
}

A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startMatch;
resetPositions();
cam.position.set(0, 6, 15);
shell.start(update);
