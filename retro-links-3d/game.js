/* Retro Links 3D: Search Sector Golf. N64/PS1 style 3D golf, 3 holes laid out as evidence search sectors. v2: bounce physics fix, golfer offset fix, sky dome, particles, ball shadow. A timed academic question before each shot can power up the swing. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, skyDome, Particles, labelTexture, evidenceMarker, sceneTape, blobShadow } from "../shared/n64/engine.js";

const shell = new Shell({});
const scene = shell.scene, cam = shell.camera;
const A = window.TFRAcademic;
const stage = shell.stage;

const sky = skyDome(scene, { top: "#174a86", mid: "#5fa8d6", horizon: "#cfeaf6", bottom: "#3f8a3a", clouds: 10, radius: 450 });
cam.far = 1000; cam.updateProjectionMatrix();
const parts = new Particles(scene, 300, 0.35);
scene.fog = new THREE.Fog(0xbfe0f0, 90, 260);
scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x3d6b32, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(-20, 40, 10); scene.add(sun);

const roughTex = canvasTexture(64, 64, (c, w, h) => {
  c.fillStyle = "#3f8a3a"; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) { c.fillStyle = (y / 8) % 2 ? "#458f3e" : "#3a8236"; c.fillRect(0, y, w, 4); }
  for (let i = 0; i < 400; i++) { c.fillStyle = Math.random() < 0.5 ? "#4f9c45" : "#2f6f2c"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 2); }
  dither(c, w, h, 12);
}, [30, 60]);
const rough = new THREE.Mesh(new THREE.PlaneGeometry(300, 600), new THREE.MeshLambertMaterial({ map: roughTex }));
rough.rotation.x = -Math.PI / 2; rough.position.z = -200; scene.add(rough);

const fairTex = canvasTexture(32, 32, (c, w, h) => { for (let y = 0; y < h; y += 8) { c.fillStyle = (y / 8) % 2 ? "#6cc25a" : "#62b551"; c.fillRect(0, y, w, 8); } dither(c, w, h, 10); }, [4, 30]);
const greenTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#86d873"; c.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { c.fillStyle = "#7ccc69"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 2, 1); } dither(c, w, h, 8); });
const sandTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#e2c892"; c.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { c.fillStyle = "#d2b57c"; c.fillRect((Math.random() * w) | 0, (Math.random() * h) | 0, 1, 1); } dither(c, w, h, 10); });
const waterTex = canvasTexture(32, 32, (c, w, h) => { c.fillStyle = "#2f7fbf"; c.fillRect(0, 0, w, h); c.fillStyle = "#5aa3d8"; for (let y = 2; y < h; y += 6) c.fillRect(0, y, w, 1); dither(c, w, h, 10); }, [3, 3]);

const HOLESETS = [
  [ { len: 150, par: 3, bunkers: [[6, -110, 5]], water: [] },
    { len: 230, par: 4, bunkers: [[-8, -150, 6], [9, -200, 5]], water: [[12, -120, 9]] },
    { len: 300, par: 5, bunkers: [[-10, -190, 6], [8, -250, 6]], water: [[-14, -230, 10]] } ],
  [ { len: 175, par: 3, bunkers: [[-5, -150, 5], [6, -160, 4]], water: [[0, -95, 7]] },
    { len: 260, par: 4, bunkers: [[7, -170, 6], [-8, -235, 5]], water: [[-11, -140, 10]] },
    { len: 330, par: 5, bunkers: [[9, -200, 6], [-9, -280, 6], [4, -310, 4]], water: [[12, -250, 10]] } ],
  [ { len: 165, par: 3, bunkers: [[-6, -130, 5]], water: [[7, -100, 8]] },
    { len: 250, par: 4, bunkers: [[8, -160, 6], [-7, -220, 6]], water: [[-12, -170, 10]] },
    { len: 320, par: 5, bunkers: [[-9, -210, 6], [10, -270, 6]], water: [[0, -150, 9], [-13, -260, 9]] } ]
];
const ARC = window.TFRArcade;
const STG = () => ((ARC && ARC.stage) || 1);
let HOLES = HOLESETS[STG() - 1];
/* wind (m/s sideways push in flight): storm stage always, hard difficulty adds a light breeze */
function windFor() { const d = ARC ? ARC.diff() : "normal"; const base = STG() === 3 ? 7 : d === "hard" ? 3 : 0; return base ? (Math.random() < 0.5 ? -1 : 1) * base * (0.6 + Math.random() * 0.4) * (d === "easy" ? 0.6 : 1) : 0; }
const holeGroup = new THREE.Group(); scene.add(holeGroup);
let hole = 0, H = HOLES[0];
function buildHole(i) {
  holeGroup.clear(); H = HOLES[i];
  const fw = new THREE.Mesh(new THREE.PlaneGeometry(26, H.len + 40), new THREE.MeshLambertMaterial({ map: fairTex }));
  fw.rotation.x = -Math.PI / 2; fw.position.set(0, 0.01, -(H.len) / 2); holeGroup.add(fw);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(11, 18), new THREE.MeshLambertMaterial({ map: greenTex }));
  gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0.02, -H.len); holeGroup.add(gr);
  const tee = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 3), new THREE.MeshLambertMaterial({ color: 0x6cc25a })); tee.position.set(0, 0.05, 2); holeGroup.add(tee);
  for (const [x, z, r] of H.bunkers) { const b = new THREE.Mesh(new THREE.CircleGeometry(r, 12), new THREE.MeshLambertMaterial({ map: sandTex })); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.03, z); b.scale.x = 1.3; holeGroup.add(b); }
  for (const [x, z, r] of H.water) { const b = new THREE.Mesh(new THREE.CircleGeometry(r, 12), new THREE.MeshLambertMaterial({ map: waterTex })); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.03, z); b.scale.x = 1.2; holeGroup.add(b); }
  const cup = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), new THREE.MeshBasicMaterial({ color: 0x101010 })); cup.rotation.x = -Math.PI / 2; cup.position.set(0, 0.04, -H.len); holeGroup.add(cup);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), new THREE.MeshLambertMaterial({ color: 0xffffff })); pole.position.set(0, 1.6, -H.len); holeGroup.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshLambertMaterial({ map: labelTexture("E" + (i + 1), "#FF4D6D", "#ffffff", 32, 20), side: THREE.DoubleSide })); flag.position.set(0.55, 2.8, -H.len); holeGroup.add(flag);
  for (let k = 0; k < 8; k++) { const m = evidenceMarker(k + 1, k % 2 ? "#7EC8E3" : "#F27A1A"); m.scale.setScalar(2.2); m.position.set((k % 2 ? 1 : -1) * (14 + Math.random() * 4), 0, -20 - k * (H.len / 9)); holeGroup.add(m); }
  holeGroup.add(sceneTape({ x: -13.5, z: 8 }, { x: -13.5, z: -H.len - 14 }, 0.8)); holeGroup.add(sceneTape({ x: 13.5, z: -H.len - 14 }, { x: 13.5, z: 8 }, 0.8));
  // trees along both sides
  for (let z = 6; z > -H.len - 30; z -= 11) for (const sx of [-1, 1]) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.4, 5), new THREE.MeshLambertMaterial({ color: 0x6b4526 })); trunk.position.y = 1.2; t.add(trunk);
    const top = new THREE.Mesh(new THREE.ConeGeometry(2.2 + Math.random(), 5 + Math.random() * 2, 6), new THREE.MeshLambertMaterial({ color: Math.random() < 0.5 ? 0x2c6e33 : 0x347a38, flatShading: true })); top.position.y = 4.6; t.add(top);
    t.position.set(sx * (24 + Math.random() * 10), 0, z + Math.random() * 4); holeGroup.add(t);
  }
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(30 + k * 5, 30 + k * 6, 5), new THREE.MeshLambertMaterial({ color: 0x5d7f9a, flatShading: true })); m.position.set(-90 + k * 45, 12, -H.len - 120); holeGroup.add(m); }
}

/* golfer */
function golfer() {
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: 0x7ec8e3, flatShading: true }), skin = new THREE.MeshLambertMaterial({ color: 0xd9a37a, flatShading: true }), pants = new THREE.MeshLambertMaterial({ color: 0xf2f2f2, flatShading: true });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.8, 6), shirt); torso.position.y = 1.2; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 5), skin); head.position.y = 1.85; g.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.12, 6), new THREE.MeshLambertMaterial({ color: 0xf27a1a })); cap.position.y = 2.03; g.add(cap);
  for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.85, 5), pants); leg.position.set(sx * 0.15, 0.42, 0); g.add(leg); }
  const arms = new THREE.Group(); arms.position.set(0, 1.5, 0.1); g.add(arms);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.75, 5), skin); arm.position.set(0, -0.35, 0.1); arm.rotation.x = -0.3; arms.add(arm);
  const club = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 4), new THREE.MeshLambertMaterial({ color: 0xcccccc })); club.position.set(0, -0.95, 0.35); club.rotation.x = -0.5; arms.add(club);
  const headC = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), new THREE.MeshLambertMaterial({ color: 0x333333 })); headC.position.set(0, -1.45, 0.62); arms.add(headC);
  /* v3 detail: neck, collar, belt, shoes, cap brim, glove, second arm on the grip, golf bag */
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1f2b, flatShading: true }), white = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 5), skin); neck.position.y = 1.64; g.add(neck);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.08, 6), white); collar.position.y = 1.6; g.add(collar);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 6), dark); belt.position.y = 0.84; g.add(belt);
  for (const sx of [-1, 1]) { const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.32), white); shoe.position.set(sx * 0.15, 0.05, 0.06); g.add(shoe); }
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.2), new THREE.MeshLambertMaterial({ color: 0xf27a1a })); brim.position.set(0, 1.98, 0.27); g.add(brim);
  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.75, 5), skin); arm2.position.set(0.12, -0.35, 0.1); arm2.rotation.set(-0.3, 0, 0.18); arms.add(arm2);
  const glove = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), white); glove.position.set(0, -0.72, 0.22); arms.add(glove);
  const bag = new THREE.Group(); bag.position.set(0.95, 0, 0.6); bag.rotation.z = -0.25; g.add(bag);
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.9, 7), new THREE.MeshLambertMaterial({ color: 0xff4d6d, flatShading: true })); bb.position.y = 0.5; bag.add(bb);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), white); c.position.set(-0.08 + i * 0.08, 1.1, 0); bag.add(c); }
  g.userData.bag = bag;
  g.userData.arms = arms;
  return g;
}
const player = golfer(); scene.add(player);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffffff })); scene.add(ball);
const bshadow = blobShadow(0.22, 0.4); scene.add(bshadow);
const aimLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
aimLine.rotation.x = -Math.PI / 2; scene.add(aimLine);

/* power meter (DOM) */
const meter = document.createElement("div");
meter.style.cssText = "position:absolute;right:10px;top:44px;width:18px;height:40%;background:rgba(8,16,29,.75);border:2px solid #fff;border-radius:6px;overflow:hidden;display:none";
meter.innerHTML = '<i style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#4ADE80,#7EC8E3)"></i><u style="position:absolute;left:0;right:0;height:3px;background:#F27A1A;bottom:85%"></u>';
stage.appendChild(meter);

const S = { mode: "title", phase: "aim", hole: 1, strokes: 0, total: 0, score: 0, par: 0, bp: new THREE.Vector3(), bv: new THREE.Vector3(), aim: 0, power: 0, dir: 1, lie: "tee", charged: false, powerShot: false, results: [] };
window.TFRGame = S;

function lieAt(p) {
  const dHole = Math.hypot(p.x, p.z + H.len);
  if (dHole < 11) return "green";
  for (const [x, z, r] of H.water) { const dx = (p.x - x) / 1.2, dz = p.z - z; if (Math.hypot(dx, dz) < r) return "water"; }
  for (const [x, z, r] of H.bunkers) { const dx = (p.x - x) / 1.3, dz = p.z - z; if (Math.hypot(dx, dz) < r) return "bunker"; }
  if (Math.abs(p.x) < 13 && p.z < 10 && p.z > -H.len - 20) return "fairway";
  return "rough";
}
function placePlayer() {
  player.position.set(S.bp.x + Math.cos(S.aim) * 0.9 + Math.sin(S.aim) * 0.2, 0, S.bp.z - Math.sin(S.aim) * 0.9 + Math.cos(S.aim) * 0.2);
  player.rotation.y = S.aim;
  ball.position.copy(S.bp); ball.position.y = 0.18;
  aimLine.position.set(S.bp.x - Math.sin(S.aim) * 7, 0.05, S.bp.z - Math.cos(S.aim) * 7);
  aimLine.rotation.z = S.aim;
  aimLine.visible = S.phase === "aim" || S.phase === "power";
}
function startHole(i) {
  hole = i; buildHole(i); S.hole = i + 1; S.strokes = 0; S.par = H.par; S.wind = windFor();
  S.bp.set(0, 0, 0); S.lie = "tee"; S.aim = 0; S.phase = "aim"; S.charged = false; S.powerShot = false; S.lastSafe = S.bp.clone();
  S.mode = "play"; placePlayer();
  cam.position.set(0, 4.5, 8); cam.lookAt(0, 0, -20);
  shell.banner("Hole " + S.hole + "  Par " + H.par + (S.wind ? "  Wind " + (S.wind > 0 ? "right " : "left ") + Math.abs(S.wind).toFixed(0) + " m/s" : ""), 1700);
}
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  HOLES = HOLESETS[STG() - 1];
  S.total = 0; S.score = 0; S.results = []; startHole(0); shell.clearPressed();
}
function finishHole() {
  const diff = S.strokes - H.par;
  const names = { "-3": "Albatross", "-2": "Eagle", "-1": "Birdie", "0": "Par", "1": "Bogey", "2": "Double bogey" };
  const nm = names[String(diff)] || (diff > 0 ? "+" + diff : String(diff));
  S.results.push("Hole " + S.hole + ": " + S.strokes + " (" + nm + ")");
  S.total += S.strokes;
  S.score += Math.max(50, 400 - diff * 100);
  shell.banner(nm + "! " + S.strokes + " strokes", 1600, diff <= 0 ? "#4ADE80" : "#F27A1A");
  S.phase = "holed"; S.timer = 2.0;
}
function endGame() {
  S.mode = "over"; meter.style.display = "none";
  const st = A.stats(); S.score += st.right * 50;
  const b = saveBest("links", S.score);
  document.getElementById("end-card").innerHTML = '<h2>Round complete</h2><p>' + S.results.join("<br>") + '</p>' +
    '<p>Total strokes: <b>' + S.total + '</b> (par ' + HOLES.reduce((a, h) => a + h.par, 0) + ')</p>' +
    '<p>Score: <b>' + S.score + '</b> (questions correct: ' + st.right + ' of ' + st.asked + ')</p>' +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Play again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
}

let asking = false;
async function askPower() {
  if (asking) return; asking = true;
  const r = await A.ask(stage, { seconds: 15, moment: "Sector search: answer correctly for a power shot", reward: "Evidence processed. Power shot ready.", miss: "Normal swing only." });
  asking = false;
  if (r.correct) { S.charged = true; S.score += 25; shell.banner("Power shot ready", 900, "#4ADE80"); } else S.charged = false;
  shell.clearPressed();
}

function swing(p) {
  let maxD = S.lie === "green" ? 28 : 175;
  if (S.lie === "bunker") maxD *= 0.6;
  if (S.lie === "rough") maxD *= 0.8;
  if (S.charged) { maxD *= 1.25; S.charged = false; shell.banner("Power shot", 700, "#F27A1A"); }
  const dist = Math.max(2, maxD * p);
  S.strokes++;
  S.lastSafe = S.bp.clone();
  if (S.lie === "green" || dist < 25) {
    // putt / chip: roll
    const v = Math.sqrt(2 * 3.2 * dist) * 1.05;
    S.bv.set(-Math.sin(S.aim) * v, 0, -Math.cos(S.aim) * v); S.rolling = true;
  } else {
    const T = 1.2 + dist / 60;
    S.bv.set(-Math.sin(S.aim) * dist / T, 4.9 * T / 2 * 1.6, -Math.cos(S.aim) * dist / T); S.rolling = false;
  }
  S.phase = "flight"; meter.style.display = "none";
  shell.sfx(S.rolling ? "click" : "hit"); if (!S.rolling && p > 0.9) shell.shake(0.2);
}

function updateBall(dt) {
  const steps = 4, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    if (S.bp.y > 0 || S.bv.y > 0) { S.bv.y -= 16 * h; if (S.wind && !S.rolling) S.bv.x += S.wind * 0.35 * h; }
    S.bp.addScaledVector(S.bv, h);
    if (S.bp.y <= 0) {
      S.bp.y = 0;
      const lie = lieAt(S.bp);
      if (lie === "water") { shell.sfx("whoosh"); parts.burst(new THREE.Vector3(S.bp.x, 0.1, S.bp.z), 30, 0x7ec8e3, 4, 9, 0.8); S.strokes++; shell.banner("Water hazard: 1 stroke penalty", 1400, "#FF4D6D"); S.bp.copy(S.lastSafe); S.bv.set(0, 0, 0); land(); return; }
      const impact = S.bv.y < -2.5;
      if (impact) shell.sfx("bounce");
      if (impact) parts.burst(new THREE.Vector3(S.bp.x, 0.1, S.bp.z), lie === "bunker" ? 24 : 8, lie === "bunker" ? 0xe2c892 : 0x4f9c45, lie === "bunker" ? 4 : 2.5, 9, 0.7);
      if (impact && lie !== "bunker") { S.bv.y = -S.bv.y * 0.35; S.bv.x *= 0.6; S.bv.z *= 0.6; S.rolling = true; }
      else { S.bv.y = 0; S.rolling = true; }
      if (S.rolling) { const f = lie === "green" ? 3.2 : lie === "bunker" ? 9 : lie === "rough" ? 6 : 4.2; const sp = Math.hypot(S.bv.x, S.bv.z); const ns = Math.max(0, sp - f * h); if (sp > 0) { S.bv.x *= ns / sp; S.bv.z *= ns / sp; } }
    }
    const dHole = Math.hypot(S.bp.x, S.bp.z + H.len);
    if (dHole < 0.45 && Math.hypot(S.bv.x, S.bv.z) < 7 && S.bp.y < 0.1) { S.bp.set(0, 0, -H.len); S.bv.set(0, 0, 0); shell.sfx("ding"); finishHole(); return; }
    if (S.rolling && S.bp.y <= 0.001 && Math.hypot(S.bv.x, S.bv.z) < 0.25) { S.bv.set(0, 0, 0); land(); return; }
  }
  ball.position.copy(S.bp); ball.position.y += 0.18;
}
function fx(dt) { parts.update(dt); bshadow.position.set(ball.position.x, 0.04, ball.position.z); bshadow.scale.setScalar(clamp(1 - ball.position.y * 0.05, 0.3, 1)); sky.position.set(cam.position.x, 0, cam.position.z); flagWave(); }
function flagWave() { const f = holeGroup.children.find((c) => c.geometry && c.geometry.type === "PlaneGeometry" && c.position.y === 2.8); if (f) f.rotation.y = Math.sin(performance.now() / 300) * 0.3; }
function land() {
  if (S.strokes >= H.par + 4) { S.strokes = H.par + 4; finishHole(); return; }
  S.lie = lieAt(S.bp); if (S.lie === "water") S.lie = "fairway";
  S.aim = Math.atan2(S.bp.x - 0, S.bp.z + H.len);
  S.phase = "aim"; S.powerShot = false; placePlayer();
  if (S.lie === "bunker") shell.banner("In the bunker", 900, "#F27A1A");
}

function update(dt) {
  const t = performance.now() / 1000;
  fx(dt);
  if (S.mode === "title" || S.mode === "over") {
    if (!holeGroup.children.length) { buildHole(0); S.bp.set(0, 0, 0); placePlayer(); }
    cam.position.set(Math.sin(t * 0.15) * 10, 6, 12); cam.lookAt(0, 1, -30);
  } else {
    if (S.phase === "aim" || S.phase === "power") {
      const rot = (shell.down("ArrowLeft", "a") ? 1 : 0) - (shell.down("ArrowRight", "d") ? 1 : 0);
      S.aim += rot * 0.9 * dt;
      if (shell.hit("k", "x", "Shift")) askPower();
      if (S.phase === "aim" && shell.hit(" ", "Enter", "j")) { S.phase = "power"; S.power = 0; S.dir = 1; meter.style.display = "block"; }
      else if (S.phase === "power") {
        S.power += S.dir * dt * 1.1; if (S.power >= 1) { S.power = 1; S.dir = -1; } if (S.power <= 0) { S.power = 0; S.dir = 1; }
        meter.firstChild.style.height = (S.power * 100) + "%";
        if (shell.hit(" ", "Enter", "j")) swing(S.power);
      }
      placePlayer();
      const back = new THREE.Vector3(S.bp.x + Math.sin(S.aim) * 7, 4.2, S.bp.z + Math.cos(S.aim) * 7);
      cam.position.lerp(back, 1 - Math.pow(0.001, dt));
      cam.lookAt(S.bp.x - Math.sin(S.aim) * 25, 0.5, S.bp.z - Math.cos(S.aim) * 25);
    } else if (S.phase === "flight") {
      updateBall(dt);
      const cp = new THREE.Vector3(S.bp.x + Math.sin(S.aim) * 9, 5 + S.bp.y * 0.5, S.bp.z + Math.cos(S.aim) * 9);
      cam.position.lerp(cp, 1 - Math.pow(0.01, dt)); cam.lookAt(S.bp.x, S.bp.y + 0.5, S.bp.z - 6);
    } else if (S.phase === "holed") {
      S.timer -= dt; ball.position.set(0, 0.05, -H.len);
      cam.position.lerp(new THREE.Vector3(4, 3, -H.len + 6), 1 - Math.pow(0.01, dt)); cam.lookAt(0, 1, -H.len);
      if (S.timer <= 0) { if (hole + 1 < HOLES.length) startHole(hole + 1); else endGame(); }
    }
  }
  const qs = A.stats();
  const d = Math.round(Math.hypot(S.bp.x, S.bp.z + H.len));
  shell.setHud('<span class="h sky">Hole ' + S.hole + '/3' + (S.wind ? ' &middot; wind ' + (S.wind > 0 ? '&rarr; ' : '&larr; ') + Math.abs(S.wind).toFixed(0) : '') + '</span><span class="h">Par ' + H.par + '</span><span class="h org">Strokes ' + S.strokes + '</span><span class="h">' + d + ' m to pin</span><span class="h">Score ' + S.score + '</span><span class="h grn">Q ' + qs.right + '/' + qs.asked + '</span>' + (S.charged ? '<span class="h org">Power ready</span>' : ''));
}

A.mountPicker(document.getElementById("acad")).then(() => {});
document.getElementById("start").onclick = startGame;
shell.start(update);
