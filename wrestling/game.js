/* Mat Evidence 3D: Folkstyle Wrestling. N64/PS1 style 3D high school folkstyle match with forensic questions powering key moments.
   Scoring follows the NFHS wrestling rules (2026-27): takedown 3, escape 1, reversal 2, near fall 2/3/4 (2/3/4 s), penalty progression 1-1-2-DQ,
   stalling warning-1-1-2-DQ, fall ends the match, technical fall at 15, major decision 8-14, decision 1-7, sudden victory and tiebreakers. */
import { THREE, Shell, canvasTexture, dither, saveBest, clamp, rand, Particles, labelTexture, blobShadow } from "../shared/n64/engine.js";

const shell = new Shell({});
/* render at a slightly lower internal resolution on large screens (N64-style, keeps frame rate up); phones already render small */
{
  const rz = shell.resize.bind(shell);
  shell.resize = () => {
    rz();
    const w = shell.stage.clientWidth || 640, h = shell.stage.clientHeight || 480;
    if (!shell.retro && w >= 700) shell.renderer.setSize(Math.round(w * 0.75), Math.round(h * 0.75), false);
  };
  shell.resize();
}
const scene = shell.scene, cam = shell.camera;
const stageEl = shell.stage;
const A = window.TFRAcademic;
const ARC = window.TFRArcade;

/* ---------------- settings ---------------- */
const QP = new URLSearchParams(location.search);
const plenSel = document.getElementById("opt-plen"), colSel = document.getElementById("opt-color");
try { const v = localStorage.getItem("tfr-wr-plen"); if (v) plenSel.value = v; const c = localStorage.getItem("tfr-wr-color"); if (c) colSel.value = c; } catch (e) {}
if (QP.get("plen")) plenSel.value = QP.get("plen");
plenSel.addEventListener("change", () => { try { localStorage.setItem("tfr-wr-plen", plenSel.value); } catch (e) {} });
colSel.addEventListener("change", () => { try { localStorage.setItem("tfr-wr-color", colSel.value); } catch (e) {} });
function periodLen() { const v = +plenSel.value; return [30, 60, 90, 120].includes(v) ? v : 120; }
const COLORS = { sky: 0x3f9fd0, green: 0x2fae62, red: 0xd8304f, orange: 0xf27a1a };
function playerColor() { const c = colSel.value; if (c === "orange") return COLORS.orange; if (c === "red") return COLORS.red; if (c === "green") return COLORS.green; return COLORS.sky; }
function oppColor() { return colSel.value === "orange" || colSel.value === "red" ? 0x3f9fd0 : 0xf27a1a; }

const STAGE_AI = [
  { react: 1.25, shotEvery: 6.5, sprawl: 0.25, escape: 0.35, ride: 0.35, zone: 1.15, name: "Dual Meet" },
  { react: 1.0, shotEvery: 5.0, sprawl: 0.42, escape: 0.5, ride: 0.5, zone: 1.0, name: "Regionals" },
  { react: 0.82, shotEvery: 3.8, sprawl: 0.58, escape: 0.65, ride: 0.65, zone: 0.88, name: "State" }
];
const DIFF = { easy: { react: 1.35, aggr: 0.7, zone: 1.25 }, normal: { react: 1, aggr: 1, zone: 1 }, hard: { react: 0.75, aggr: 1.3, zone: 0.82 } };
function STG() { return STAGE_AI[clamp(((ARC && ARC.stage) || 1) - 1, 0, 2)]; }
function DF() { return DIFF[ARC ? ARC.diff() : "normal"] || DIFF.normal; }

/* ---------------- arena ---------------- */
scene.background = new THREE.Color(0x0a1220);
/* no fog: keeps software-GL frame rates high */
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2230, 0.95));
const key = new THREE.DirectionalLight(0xffffff, 1.05); key.position.set(3, 12, 5); scene.add(key);
const fill = new THREE.DirectionalLight(0x9fd3ee, 0.35); fill.position.set(-6, 6, -4); scene.add(fill);

const floorTex = canvasTexture(64, 64, (c, w, h) => { c.fillStyle = "#1b2436"; c.fillRect(0, 0, w, h); c.strokeStyle = "#26324a"; for (let i = 0; i < w; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } dither(c, w, h, 10); }, [14, 14]);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshLambertMaterial({ map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.12; scene.add(floor);

/* mat: square mat with protection area, 28 ft circle, 10 ft inner circle, 1 ft center circle, starting lines */
const MAT_R = 7.0, WRESTLE_R = 6.4;
const matTex = canvasTexture(512, 512, (c, w, h) => {
  const R = w / 2, s = R / 8.6;
  c.fillStyle = "#2b4f7a"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#35608f"; c.beginPath(); c.arc(R, R, 7.9 * s, 0, 7); c.fill();
  c.fillStyle = "#3d6c9e"; c.beginPath(); c.arc(R, R, MAT_R * s, 0, 7); c.fill();
  c.strokeStyle = "#f4f7fb"; c.lineWidth = 4;
  c.beginPath(); c.arc(R, R, MAT_R * s, 0, 7); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.arc(R, R, 2.5 * s, 0, 7); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(R, R, 0.28 * s, 0, 7); c.stroke();
  /* starting lines: two 1-inch lines 24 inches long, 12 inches apart */
  c.lineWidth = 3; c.strokeStyle = "#7EC8E3";
  c.beginPath(); c.moveTo(R - 0.15 * s, R - 0.3 * s); c.lineTo(R - 0.15 * s, R + 0.3 * s); c.stroke();
  c.strokeStyle = "#F27A1A";
  c.beginPath(); c.moveTo(R + 0.15 * s, R - 0.3 * s); c.lineTo(R + 0.15 * s, R + 0.3 * s); c.stroke();
  /* evidence-style corner labels */
  c.fillStyle = "rgba(255,255,255,.75)"; c.font = "bold 16px monospace"; c.textAlign = "center";
  c.fillText("CASE FILE MAT", R, R - 7.35 * s);
  const gl = c.createRadialGradient(R, R, 10, R, R, 6.8 * s); gl.addColorStop(0, "rgba(235,246,255,.20)"); gl.addColorStop(1, "rgba(235,246,255,0)");
  c.fillStyle = gl; c.beginPath(); c.arc(R, R, 6.8 * s, 0, 7); c.fill();
  dither(c, w, h, 10);
});
const matBase = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.12, 17.6), new THREE.MeshLambertMaterial({ color: 0x1d3554 })); matBase.position.y = -0.06; scene.add(matBase);
const mat = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 17.2), new THREE.MeshLambertMaterial({ map: matTex })); mat.rotation.x = -Math.PI / 2; scene.add(mat);

/* bleachers and crowd */
function bleachers(z, flip) {
  const g = new THREE.Group();
  const cols = [0x7EC8E3, 0xF27A1A, 0xffffff, 0xFF4D6D, 0x4ADE80, 0x9fb3c8], skins = [0xd9a37a, 0xb9825a, 0x8a5a3a, 0xe8c4a0];
  const people = [];
  for (let r = 0; r < 4; r++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(30, 0.6, 1.4), new THREE.MeshLambertMaterial({ color: 0x2a3650 }));
    step.position.set(0, 0.3 + r * 0.6, -r * 1.4); g.add(step);
    for (let i = 0; i < 26; i++) { if (Math.random() < 0.18) continue; people.push([-12.5 + i + (r % 2) * 0.4, 0.92 + r * 0.6, -r * 1.4, (i * 7 + r * 3) % cols.length, (i + r) % 4]); }
  }
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.62, 0.34), new THREE.MeshLambertMaterial({ flatShading: true }), people.length);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), new THREE.MeshLambertMaterial({}), people.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  people.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); body.setMatrixAt(i, m); body.setColorAt(i, c.setHex(cols[p[3]])); m.makeTranslation(p[0], p[1] + 0.44, p[2]); head.setMatrixAt(i, m); head.setColorAt(i, c.setHex(skins[p[4]])); });
  g.add(body); g.add(head);
  g.position.set(0, 0, z); if (flip) g.rotation.y = Math.PI; scene.add(g);
}
bleachers(-13, false); bleachers(15, true);
for (const sx of [-1, 1]) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 9, 40), new THREE.MeshLambertMaterial({ color: 0x14203a })); wall.position.set(sx * 17, 4.5, 0); scene.add(wall);
}
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), new THREE.MeshLambertMaterial({ color: 0x14203a })); backWall.position.set(0, 4.5, -19); scene.add(backWall);

/* arena lights: truss with lamps and soft cones */
const cones = [];
{
  const truss = new THREE.Mesh(new THREE.BoxGeometry(16, 0.25, 0.25), new THREE.MeshLambertMaterial({ color: 0x555f72 })); truss.position.set(0, 9.2, 0); scene.add(truss);
  for (let i = -2; i <= 2; i++) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.4, 8), new THREE.MeshBasicMaterial({ color: 0xf2f8ff })); lamp.position.set(i * 3.2, 8.9, 0); scene.add(lamp);
    /* light beam painted on the mat glow instead of a transparent cone (cheaper to render) */
  }
}

/* scoreboard */
const sbCanvas = document.createElement("canvas"); sbCanvas.width = 512; sbCanvas.height = 192;
const sbTex = new THREE.CanvasTexture(sbCanvas); sbTex.magFilter = THREE.LinearFilter; sbTex.minFilter = THREE.LinearFilter; sbTex.colorSpace = THREE.SRGBColorSpace;
const scoreboard = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.7), new THREE.MeshBasicMaterial({ map: sbTex })); scoreboard.position.set(0, 6.2, -12.6); scene.add(scoreboard);
const sbFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.1, 0.3), new THREE.MeshLambertMaterial({ color: 0x05090f })); sbFrame.position.set(0, 6.2, -12.8); scene.add(sbFrame);

/* ---------------- characters ---------------- */
function lam(color) { return new THREE.MeshLambertMaterial({ color, flatShading: true }); }
function makeWrestler(singlet, skin) {
  const g = new THREE.Group();
  const mS = lam(singlet), mK = lam(skin), mShoe = lam(0xf2f2f2), mDark = lam(0x1a1f2b), mTrim = lam(0xf4f7fb);
  const hips = new THREE.Group(); hips.position.y = 0.92; g.add(hips);
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.26, 7), mS); pelvis.position.y = 0.02; hips.add(pelvis);
  const torsoG = new THREE.Group(); torsoG.position.y = 0.12; hips.add(torsoG);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.19, 0.56, 7), mS); torso.position.y = 0.28; torsoG.add(torso);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.24, 0.06, 7), mTrim); stripe.position.y = 0.36; torsoG.add(stripe);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 6), mK); neck.position.y = 0.6; torsoG.add(neck);
  const headG = new THREE.Group(); headG.position.y = 0.66; torsoG.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mK); head.position.y = 0.08; headG.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.156, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mDark); hair.position.y = 0.1; headG.add(hair);
  /* headgear: ear cups and straps */
  for (const sx of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8), mDark); cup.rotation.z = Math.PI / 2; cup.position.set(sx * 0.15, 0.07, 0); headG.add(cup); }
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.014, 4, 10), mDark); strap.rotation.y = Math.PI / 2; strap.position.y = 0.08; headG.add(strap);
  const arms = [], legs = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.28, 0.5, 0); torsoG.add(sh);
    const ua = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.32, 6), mK); ua.position.y = -0.16; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -0.32; sh.add(el);
    const fa = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.3, 6), mK); fa.position.y = -0.15; el.add(fa);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), mK); hand.position.y = -0.32; el.add(hand);
    sh.rotation.z = sx * 0.25; arms.push({ sh, el, sx });
    const hp = new THREE.Group(); hp.position.set(sx * 0.11, -0.08, 0); hips.add(hp);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.42, 6), mK); th.position.y = -0.21; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.4, 6), mK); sn.position.y = -0.2; kn.add(sn);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.27), mShoe); shoe.position.set(0, -0.4, 0.06); kn.add(shoe);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 6), mTrim); pad.position.y = -0.06; kn.add(pad);
    legs.push({ hp, kn, sx });
  }
  const shadow = blobShadow(0.42, 0.35); g.add(shadow);
  g.userData = { hips, torsoG, headG, arms, legs, shadow, singletMat: mS };
  return g;
}
const P = makeWrestler(playerColor(), 0xd9a37a), O = makeWrestler(oppColor(), 0xb9825a);
scene.add(P); scene.add(O);

function makeRef() {
  const g = new THREE.Group();
  const shirtTex = canvasTexture(16, 16, (c, w, h) => { c.fillStyle = "#f4f4f4"; c.fillRect(0, 0, w, h); c.fillStyle = "#1a1f2b"; for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 2, h); });
  const shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.62, 7), new THREE.MeshLambertMaterial({ map: shirtTex, flatShading: true })); shirt.position.y = 1.2; g.add(shirt);
  const pants = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.8, 7), lam(0x1a1f2b)); pants.position.y = 0.45; g.add(pants);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), lam(0xc9916a)); head.position.y = 1.66; g.add(head);
  const arm = new THREE.Group(); arm.position.set(0.25, 1.45, 0); g.add(arm);
  const am = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.5, 5), new THREE.MeshLambertMaterial({ map: shirtTex })); am.position.y = -0.25; arm.add(am);
  g.userData = { arm };
  const sh = blobShadow(0.36, 0.3); g.add(sh);
  return g;
}
const REF = makeRef(); scene.add(REF);
const parts = new Particles(scene, 240, 0.09);

/* poses: [hipY, torsoRotX, shoulderX, elbowX, hipRotX, kneeRotX, bodyRotX (whole), bodyY offset] applied simply */
const POSES = {
  stance: { crouch: 0.12, torso: 0.35, sh: -0.9, el: -0.6, hip: -0.35, knee: 0.55, lie: 0 },
  low: { crouch: 0.3, torso: 0.75, sh: -1.1, el: -0.4, hip: -0.8, knee: 1.2, lie: 0 },
  shot: { crouch: 0.42, torso: 1.1, sh: -1.5, el: -0.2, hip: -1.0, knee: 1.4, lie: 0 },
  sprawl: { crouch: 0.55, torso: 1.25, sh: -0.4, el: -0.2, hip: 0.9, knee: 0.2, lie: 0 },
  tie: { crouch: 0.14, torso: 0.4, sh: -1.3, el: -0.9, hip: -0.4, knee: 0.6, lie: 0 },
  top: { crouch: 0.5, torso: 1.15, sh: -1.3, el: -0.5, hip: -1.4, knee: 1.9, lie: 0 },
  bottom: { crouch: 0.5, torso: 1.25, sh: -1.4, el: -0.2, hip: -1.5, knee: 2.0, lie: 0 },
  down: { crouch: 0.62, torso: 1.45, sh: -1.6, el: -0.1, hip: -1.6, knee: 2.2, lie: 0 },
  stand: { crouch: 0.0, torso: 0.0, sh: 0, el: -0.1, hip: 0, knee: 0, lie: 0 },
  back: { crouch: 0.0, torso: 0, sh: -0.6, el: -0.3, hip: -0.3, knee: 0.6, lie: -Math.PI / 2 },
  cover: { crouch: 0.45, torso: 1.3, sh: -1.4, el: -0.6, hip: -1.2, knee: 1.8, lie: 0 },
  win: { crouch: 0, torso: 0, sh: -2.9, el: -0.1, hip: 0, knee: 0, lie: 0 }
};
function applyPose(w, name, dt, extra) {
  const p = POSES[name] || POSES.stance, u = w.userData, k = 1 - Math.pow(0.0005, dt);
  const L = (o, prop, v) => { o[prop] += (v - o[prop]) * k; };
  L(u.hips.position, "y", 0.92 - p.crouch);
  L(u.torsoG.rotation, "x", p.torso);
  u.arms.forEach((a, i) => { L(a.sh.rotation, "x", p.sh + (extra && extra.armSwing ? Math.sin(extra.armSwing + i * 3) * 0.15 : 0)); L(a.el.rotation, "x", p.el); });
  u.legs.forEach((l) => { L(l.hp.rotation, "x", p.hip); L(l.kn.rotation, "x", p.knee); });
  L(w.rotation, "x", p.lie);
  u.shadow.rotation.x = -Math.PI / 2 - w.rotation.x;
}

/* ---------------- DOM: meters, stamina, choice ---------------- */
function mk(tag, id, html) { const e = document.createElement(tag); if (id) e.id = id; if (html != null) e.innerHTML = html; return e; }
const meter = mk("div", "wmeter", '<div class="zone ok"></div><div class="zone"></div><div class="mk"></div><div class="lbl"></div>'); stageEl.appendChild(meter);
const stam = mk("div", "stam", '<div class="row"><span>YOU</span><div class="bar"><i></i></div></div><div class="row"><span>OPP</span><div class="bar o"><i></i></div></div><span class="pw">Power: none</span>'); stageEl.appendChild(stam);
const posTag = mk("div", "wpos", ""); stageEl.appendChild(posTag);
const choiceEl = mk("div", "", '<div class="card"><h3 id="wc-title">Choice</h3><p id="wc-text"></p><div class="ch" id="wc-btns"></div></div>'); choiceEl.id = "wchoice"; choiceEl.hidden = true; stageEl.appendChild(choiceEl);
const mvBtns = [...document.querySelectorAll(".tbtn.mv")];

/* ---------------- match state ---------------- */
const S = {
  mode: "title", phase: "idle", pos: "neutral", period: 1, periodName: "P1", clock: 120, plen: 120,
  me: 0, op: 0, stamP: 100, stamO: 100, power: 0, log: [],
  angle: 0, dist: 1.5, level: false, tie: 0, timer: 0, pause: 0,
  meter: null, oppShot: null, aiT: 3, aiMat: 0, idleP: 0, idleO: 0,
  stallP: 0, stallO: 0, penP: 0, penO: 0, nf: null, pin: null, ride: 0,
  choiceFor: { 2: null, 3: null }, tossWinner: "me", tb: null, sv: false, ot: 0,
  result: null, winner: null, anim: null, score: 0, breakdown: false, stats: { td: 0, e: 0, r: 0, nf: 0, pins: 0 }, firstScorer: null
};
window.TFRGame = S;

const MOVES = {
  neutral: [
    { id: "single", n: "Single leg", cost: 14, zone: 0.2, base: 0.62 },
    { id: "double", n: "Double leg", cost: 20, zone: 0.15, base: 0.7 },
    { id: "hic", n: "High-crotch", cost: 17, zone: 0.13, base: 0.66 }],
  top: [
    { id: "break", n: "Breakdown", cost: 8, zone: 0.22, base: 0.7 },
    { id: "tilt", n: "Tilt", cost: 16, zone: 0.15, base: 0.6 },
    { id: "half", n: "Half nelson", cost: 20, zone: 0.12, base: 0.5 }],
  bottom: [
    { id: "stand", n: "Stand-up", cost: 12, zone: 0.2, base: 0.66 },
    { id: "sitout", n: "Sit-out", cost: 14, zone: 0.16, base: 0.62 },
    { id: "switch", n: "Switch", cost: 18, zone: 0.13, base: 0.55 }]
};
const MKEYS = ["j", "k", "l"];
function curMoves() { return MOVES[S.pos] || MOVES.neutral; }
function setMoveLabels() {
  const m = curMoves();
  mvBtns.forEach((b, i) => { b.textContent = m[i].n.replace(" leg", "").replace("High-crotch", "Hi-C").replace("Half nelson", "Nelson").replace("Stand-up", "Stand").replace("Breakdown", "Break"); });
}

function fmt(t) { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); }
function logIt(s) { S.log.push(S.periodName + " " + fmt(S.clock) + ": " + s); }
function say(t, ms, c) { shell.banner(t, ms || 1100, c || "#7EC8E3"); }

/* scoreboard drawing */
let sbKey = "";
function drawBoard() {
  const k = [S.me, S.op, Math.ceil(S.clock), S.periodName, S.pos, S.mode].join("|"); if (k === sbKey) return; sbKey = k;
  const c = sbCanvas.getContext("2d"), w = 512, h = 192;
  c.fillStyle = "#05090f"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#7EC8E3"; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = "#7EC8E3"; c.font = "bold 30px monospace"; c.fillText("HOME", 110, 40);
  c.fillStyle = "#F27A1A"; c.fillText("AWAY", 402, 40);
  c.font = "bold 96px monospace"; c.fillStyle = "#ffffff";
  c.fillText(String(S.me), 110, 118); c.fillText(String(S.op), 402, 118);
  c.fillStyle = "#7EC8E3"; c.font = "bold 64px monospace"; c.fillText(fmt(S.clock), 256, 100);
  c.fillStyle = "#ffffff"; c.font = "bold 26px monospace"; c.fillText(S.periodName, 256, 160);
  c.fillStyle = "#9fc6d8"; c.font = "bold 18px monospace"; c.fillText("MAT EVIDENCE", 256, 30);
  sbTex.needsUpdate = true;
}

/* bracket (light case-file theme) */
const BKEY = "tfr-wr-bracket";
function bracket() { try { return JSON.parse(localStorage.getItem(BKEY) || "{}") || {}; } catch (e) { return {}; } }
function drawBracket() {
  const b = bracket(), st = (ARC && ARC.stage) || 1, host = document.getElementById("bracket"); if (!host) return;
  host.innerHTML = ["Dual Meet", "Regionals", "State"].map((n, i) => {
    const r = b[i + 1]; const cls = r ? (r.won ? "won" : "lost") : (i + 1 === st ? "now" : "");
    return '<div class="cf ' + cls + '"><b>Case ' + String(i + 1).padStart(2, "0") + ": " + n + "</b>" + (r ? r.text : (i + 1 === st ? "Next match" : "Pending")) + "</div>";
  }).join("");
}

/* ---------------- scoring ---------------- */
function addPts(who, n, why) {
  if (who === "me") S.me += n; else S.op += n;
  if (!S.firstScorer && n > 0) S.firstScorer = who;
  logIt((who === "me" ? "Home" : "Away") + " " + why + (n ? " +" + n : ""));
  if (n > 0) shell.sfx(who === "me" ? "score" : "hit");
  if (S.sv && n > 0) { finish(who, "SUDDEN VICTORY"); return; }
  checkTech();
}
function checkTech() {
  if (S.result) return;
  if (S.nf || S.pin) return; /* near-fall continues until criteria end */
  if (S.me - S.op >= 15) finish("me", "TECHNICAL FALL");
  else if (S.op - S.me >= 15) finish("op", "TECHNICAL FALL");
}
function penalty(offender, kind) {
  /* kind: stall or pen. Offender is "me" or "op"; points go to the other wrestler. */
  const other = offender === "me" ? "op" : "me";
  if (kind === "stall") {
    const c = offender === "me" ? ++S.stallP : ++S.stallO;
    if (c === 1) { logIt((offender === "me" ? "Home" : "Away") + " stalling warning"); say("Stalling warning: " + (offender === "me" ? "Home" : "Away"), 1100, "#F27A1A"); }
    else if (c === 2 || c === 3) { addPts(other, 1, "stalling point"); say("Stalling " + c + ": " + (other === "me" ? "Home" : "Away") + " +1", 1100, "#F27A1A"); }
    else if (c === 4) { addPts(other, 2, "stalling"); say("Stalling 4: +2, " + (other === "me" ? "Home" : "Away") + " chooses", 1300, "#F27A1A"); if (!S.result) restartChoice(other); }
    else { finish(other, "DISQUALIFICATION"); }
  } else {
    const c = offender === "me" ? ++S.penP : ++S.penO;
    if (c <= 2) { addPts(other, 1, "penalty"); say("Penalty: " + (other === "me" ? "Home" : "Away") + " +1", 1100, "#F27A1A"); }
    else if (c === 3) { addPts(other, 2, "penalty"); say("Penalty 3: " + (other === "me" ? "Home" : "Away") + " +2", 1100, "#F27A1A"); }
    else finish(other, "DISQUALIFICATION");
  }
}

/* ---------------- positions ---------------- */
function setPos(p, why) {
  S.pos = p; S.breakdown = false; S.ride = 0; S.nf = null; S.pin = null; S.anim = null; S.meter = null; S.oppShot = null;
  meter.style.display = "none"; setMoveLabels();
  if (why) logIt(why);
}
function resetCenter(pos) { S.angle = 0; S.dist = 1.5; setPos(pos || "neutral"); S.pause = 0.9; }

/* ---------------- timing meter ---------------- */
function zoneWidth(mv) {
  let z = mv.zone * STG().zone * DF().zone;
  if (S.pos === "neutral") { if (S.level) z *= 1.25; if (S.tie > 0) z *= 1.25; if (S.dist > 1.9) z *= 0.7; }
  if (S.pos === "top" && S.breakdown && mv.id !== "break") z *= 1.3;
  const st = who() === "me" ? S.stamP : 100; if (st < 30) z *= 0.7;
  return clamp(z, 0.06, 0.5);
}
function who() { return "me"; }
function startMeter(i, owner, kind) {
  const mv = curMoves()[i];
  if (owner === "me") {
    if (S.stamP < mv.cost * 0.5) { say("Too tired: recover", 700, "#FF4D6D"); return; }
    S.stamP = Math.max(0, S.stamP - mv.cost);
  }
  const speed = (0.95 + 0.25 * (((ARC && ARC.stage) || 1) - 1)) * (ARC && ARC.diff() === "hard" ? 1.15 : ARC && ARC.diff() === "easy" ? 0.85 : 1);
  S.meter = { i, mv, owner, kind: kind || "move", x: 0, dir: 1, speed, zone: owner === "me" ? zoneWidth(mv) : 0.2, t: 0, limit: 2.6 };
  meter.style.display = "block";
  shell.sfx("click");
}
function drawMeter() {
  const m = S.meter; if (!m) { meter.style.display = "none"; return; }
  const z = m.zone, okz = Math.min(0.5, z * 1.9);
  const ok = meter.children[0], gz = meter.children[1], mkEl = meter.children[2], lb = meter.children[3];
  ok.style.left = (50 - okz * 50) + "%"; ok.style.width = okz * 100 + "%";
  gz.style.left = (50 - z * 50) + "%"; gz.style.width = z * 100 + "%";
  mkEl.style.left = m.x * 100 + "%";
  lb.textContent = m.kind === "scramble" ? "SCRAMBLE: hit it in the green" : m.mv.n.toUpperCase() + ": hit it in the green";
}
function stopMeter() {
  const m = S.meter; if (!m) return;
  const d = Math.abs(m.x - 0.5);
  S.meter = null; meter.style.display = "none";
  let q = d <= m.zone / 2 ? 2 : d <= Math.min(0.5, m.zone * 1.9) / 2 ? 1 : 0;
  resolveMove(m, q);
}
function usePower(what) {
  if (S.power > 0) { S.power--; say("Evidence power: " + what, 1100, "#4ADE80"); shell.sfx("ding"); return true; }
  return false;
}

/* ---------------- move resolution ---------------- */
function hitFx(color) { parts.burst(new THREE.Vector3((P.position.x + O.position.x) / 2, 0.6, (P.position.z + O.position.z) / 2), 14, color || 0xffffff, 2.4, 6, 0.6); }
function takedown(by, how) {
  addPts(by, 3, "takedown (" + how + ")");
  if (S.result) return;
  setPos(by === "me" ? "top" : "bottom"); S.pause = 1.0;
  say((by === "me" ? "Takedown! +3" : "Opponent takedown +3"), 1000, by === "me" ? "#4ADE80" : "#FF4D6D");
  shell.shake(0.3); hitFx(by === "me" ? 0x4ade80 : 0xff4d6d);
  if (by === "me") S.stats.td++;
}
function resolveMove(m, q) {
  const mv = m.mv;
  S.idleP = 0;
  if (m.kind === "scramble") {
    if (q >= 1 || usePower("scramble won")) { takedown("me", "scramble"); }
    else { takedown("op", "scramble"); }
    return;
  }
  if (S.pos === "neutral") {
    const sprawl = Math.random() < STG().sprawl * DF().aggr * (mv.id === "double" ? 1.1 : 0.9) + (q === 0 ? 0.3 : 0);
    if (q === 2 || (q === 1 && !sprawl)) {
      if (q === 1 || Math.random() < 0.25) {
        if (usePower("shot finished")) { takedown("me", mv.n.toLowerCase()); return; }
      }
      if (q === 2) { takedown("me", mv.n.toLowerCase()); return; }
      takedown("me", mv.n.toLowerCase()); return;
    }
    if (q === 1 && sprawl) { say("Sprawl! Scramble", 800, "#F27A1A"); startMeter(m.i, "me", "scramble"); S.meter.zone = 0.2 * DF().zone; return; }
    /* miss */
    shell.sfx("wrong");
    if (sprawl && Math.random() < 0.55) { addPts("op", 0, "sprawl"); if (Math.random() < 0.5 * DF().aggr) { takedown("op", "go-behind"); } else { say("Shot stuffed", 800, "#FF4D6D"); S.pause = 0.6; } }
    else { say("Missed shot", 700, "#FF4D6D"); S.pause = 0.4; }
    return;
  }
  if (S.pos === "top") {
    if (mv.id === "break") {
      if (q >= 1) { S.breakdown = true; say("Breakdown", 700, "#4ADE80"); shell.sfx("hit"); hitFx(); }
      else { say("Opponent stays based", 700, "#FF4D6D"); if (Math.random() < 0.3) oppEscape("stands up"); }
    } else if (mv.id === "tilt") {
      if (q >= 1) { startNearFall(q === 2 ? 4 : 2.6); }
      else { say("Tilt failed", 700, "#FF4D6D"); if (Math.random() < 0.35) oppEscape("sit-out"); }
    } else if (mv.id === "half") {
      if (q === 2) { if (usePower("pin locked")) startPin(true); else startNearFall(4.3); }
      else if (q === 1) { if (usePower("pin locked")) startPin(true); else startNearFall(3.2); }
      else { say("Half nelson slipped", 700, "#FF4D6D"); if (Math.random() < 0.4) oppEscape("reversal try"); }
    }
    return;
  }
  if (S.pos === "bottom") {
    const rideHold = STG().ride * DF().aggr;
    if (mv.id === "stand" || mv.id === "sitout") {
      if (q === 2 || (q === 1 && Math.random() > rideHold * 0.6)) { escape("me", mv.n.toLowerCase()); }
      else if (q === 1) { say("Ridden back down", 700, "#FF4D6D"); }
      else { say(mv.n + " stopped", 700, "#FF4D6D"); if (Math.random() < 0.25 * rideHold) startOppNearFall(); }
    } else {
      if (q === 2 || (q === 1 && Math.random() > rideHold * 0.8)) { reversal("me", "switch"); }
      else if (q === 1) { if (usePower("reversal finished")) reversal("me", "switch"); else say("Switch stuffed", 700, "#FF4D6D"); }
      else { say("Switch failed", 700, "#FF4D6D"); if (Math.random() < 0.35 * rideHold) startOppNearFall(); }
    }
  }
}
function escape(by, how) {
  addPts(by, 1, "escape (" + how + ")"); if (S.result) return;
  setPos("neutral"); S.pause = 0.9; say((by === "me" ? "Escape +1" : "Opponent escape +1"), 900, by === "me" ? "#4ADE80" : "#FF4D6D");
  if (by === "me") S.stats.e++;
  if (S.tb) tbEscapeOrReversal(by);
}
function reversal(by, how) {
  addPts(by, 2, "reversal (" + how + ")"); if (S.result) return;
  setPos(by === "me" ? "top" : "bottom"); S.pause = 0.9; say((by === "me" ? "Reversal +2" : "Opponent reversal +2"), 900, by === "me" ? "#4ADE80" : "#FF4D6D");
  if (by === "me") S.stats.r++;
  if (S.tb) tbEscapeOrReversal(by);
}
function oppEscape(how) { if (S.pos !== "top") return; if (/reversal/.test(how) && Math.random() < 0.4) reversal("op", how); else escape("op", how); }

/* near fall and pin */
function startNearFall(maxHold) {
  S.nf = { t: 0, max: maxHold, by: "me", awarded: false }; S.anim = "nf";
  say("Near fall!", 700, "#F27A1A");
}
function nfPoints(t) { return t >= 4 ? 4 : t >= 3 ? 3 : t >= 2 ? 2 : 0; }
function endNearFall(escaped) {
  const nf = S.nf; if (!nf) return; S.nf = null; S.anim = null;
  const pts = nfPoints(nf.t);
  if (pts) { addPts(nf.by, pts, "near fall " + pts); if (nf.by === "me") S.stats.nf++; say((nf.by === "me" ? "Near fall " : "Opponent near fall ") + pts + " +" + pts, 1000, nf.by === "me" ? "#4ADE80" : "#FF4D6D"); }
  if (escaped && nf.by === "me" && Math.random() < 0.3) { oppEscape("escape"); }
  checkTech();
}
function startOppNearFall() { S.nf = { t: 0, max: 2 + Math.random() * 2.2, by: "op" }; S.anim = "nf"; say("Opponent tilt!", 700, "#FF4D6D"); }
function startPin(locked) {
  S.pin = { t: 0, by: "me", locked, powered: locked }; S.anim = "pin"; shell.sfx("whoosh");
  say(locked ? "Pin attempt!" : "Near fall!", 700, "#F27A1A");
}
function startOppPin() { S.pin = { t: 0, by: "op", locked: false }; S.anim = "pin"; say("Opponent pinning! Fight out", 900, "#FF4D6D"); }

/* ---------------- periods, choices, overtime ---------------- */
function pname() {
  if (S.tb) return S.tb.name;
  if (S.sv) return "SV";
  return "P" + S.period;
}
function showChoice(title, text, buttons, cb) {
  choiceEl.hidden = false; S.phase = "choice";
  choiceEl.querySelector("#wc-title").textContent = title;
  choiceEl.querySelector("#wc-text").textContent = text;
  const host = choiceEl.querySelector("#wc-btns"); host.innerHTML = "";
  buttons.forEach((b, i) => {
    const el = document.createElement("button"); el.type = "button"; el.textContent = (i + 1) + " " + b.label; if (b.cls) el.className = b.cls;
    el.onclick = () => { choiceEl.hidden = true; shell.sfx("click"); cb(b.value); };
    host.appendChild(el);
  });
  S.choiceKeys = (k) => { const n = +k; if (n >= 1 && n <= buttons.length) { host.children[n - 1].click(); return true; } return false; };
}
function applyChoice(chooser, pick) {
  /* pick: neutral, top, bottom from the chooser's view */
  let p = "neutral";
  if (pick === "top") p = chooser === "me" ? "top" : "bottom";
  if (pick === "bottom") p = chooser === "me" ? "bottom" : "top";
  resetCenter(p);
  say("Period " + S.period + ": " + (p === "neutral" ? "neutral" : p === "top" ? "you start on top" : "you start on bottom"), 1500, "#7EC8E3");
  logIt("Period " + S.period + " start: " + p);
  S.phase = "play";
}
function aiPick(chooser) {
  const mine = chooser === "me" ? S.me : S.op, theirs = chooser === "me" ? S.op : S.me;
  if (mine > theirs) return "top";
  if (mine < theirs) return "bottom";
  return Math.random() < 0.6 ? "bottom" : "top";
}
function periodChoice(per) {
  const chooser = per === 2 ? S.tossWinner : (S.tossWinner === "me" ? "op" : "me");
  S.periodName = "P" + per;
  if (chooser === "me") {
    showChoice("Period " + per + ": your choice", "Pick the starting position.", [{ label: "Neutral", value: "neutral" }, { label: "Top", value: "top", cls: "top" }, { label: "Bottom", value: "bottom", cls: "bot" }], (v) => applyChoice("me", v));
  } else {
    const v = aiPick("op");
    say("Opponent chooses " + v + " for period " + per, 1400, "#F27A1A");
    applyChoice("op", v);
  }
}
let pendingRestart = null;
function restartChoice(chooser) {
  pendingRestart = chooser;
}
function doPendingRestart() {
  const chooser = pendingRestart; pendingRestart = null;
  if (chooser === "me") showChoice("Stalling penalty: your choice", "Opponent stalled. Pick the restart position.", [{ label: "Neutral", value: "neutral" }, { label: "Top", value: "top", cls: "top" }, { label: "Bottom", value: "bottom", cls: "bot" }], (v) => { applyChoice("me", v); });
  else { applyChoice("op", aiPick("op")); }
}
function endPeriod() {
  S.meter = null; S.oppShot = null; meter.style.display = "none";
  if (S.nf) endNearFall(false);
  if (S.pin) S.pin = null;
  if (S.result) return;
  if (S.tb) { tbEnd(); return; }
  if (S.sv) { startTiebreak(1); return; }
  if (S.period < 3) { S.period++; S.clock = periodLen(); S.periodName = "P" + S.period; S.phase = "between"; S.timer = 1.2; say("End of period " + (S.period - 1), 1000, "#7EC8E3"); shell.sfx("checkpoint"); return; }
  if (S.me !== S.op) { decideWinner(); return; }
  /* tie: sudden victory, 1:00 (scaled for short periods) */
  S.sv = true; S.clock = Math.min(60, periodLen()); S.periodName = "SV"; resetCenter("neutral"); S.phase = "play";
  say("Tied: sudden victory", 1500, "#F27A1A"); logIt("Sudden victory period");
}
function startTiebreak(n) {
  S.sv = false;
  S.tb = { n, name: n === 1 ? "TB1" : n === 2 ? "TB2" : "UTB", escaped: false, bottom: null };
  S.clock = Math.min(30, periodLen() / 2); S.periodName = S.tb.name;
  if (n === 3) {
    const chooser = S.firstScorer || S.tossWinner;
    if (chooser === "me") showChoice("Ultimate tiebreaker: your choice", "Pick top or bottom.", [{ label: "Top", value: "top", cls: "top" }, { label: "Bottom", value: "bottom", cls: "bot" }], (v) => { applyChoice("me", v); S.tb.bottom = S.pos === "bottom" ? "me" : "op"; });
    else { applyChoice("op", aiPick("op")); S.tb.bottom = S.pos === "bottom" ? "me" : "op"; }
    say("Ultimate tiebreaker", 1300, "#F27A1A");
  } else {
    /* TB1: opponent chooses; TB2: the other wrestler chooses. Chooser picks top or bottom. */
    const chooser = n === 1 ? (S.tossWinner === "me" ? "op" : "me") : S.tossWinner;
    if (chooser === "me") showChoice("Tiebreaker " + n + ": your choice", "Pick top or bottom.", [{ label: "Top", value: "top", cls: "top" }, { label: "Bottom", value: "bottom", cls: "bot" }], (v) => { applyChoice("me", v); S.tb.bottom = S.pos === "bottom" ? "me" : "op"; });
    else { applyChoice("op", Math.random() < 0.5 ? "top" : "bottom"); S.tb.bottom = S.pos === "bottom" ? "me" : "op"; }
    say("Tiebreaker " + n, 1300, "#F27A1A");
  }
  logIt(S.tb.name + " start");
}
function tbEscapeOrReversal(by) {
  if (!S.tb) return;
  if (S.tb.n === 3 && by === S.tb.bottom) { finish(by, "ULTIMATE TIEBREAKER"); return; }
  S.tb.escaped = true;
}
function tbEnd() {
  const tb = S.tb;
  if (tb.n === 3) { finish(tb.bottom === "me" ? "op" : "me", "ULTIMATE TIEBREAKER (ride out)"); return; }
  if (tb.n === 1) { S.tb = null; startTiebreak(2); return; }
  S.tb = null;
  if (S.me !== S.op) { decideWinner(); return; }
  startTiebreak(3);
}

/* ---------------- result ---------------- */
function teamPts(how, margin) {
  if (/FALL/.test(how) && !/TECH/.test(how)) return 6;
  if (/DISQ|FORFEIT|DEFAULT/.test(how)) return 6;
  if (/TECH/.test(how)) return 5;
  return margin >= 8 ? 4 : 3;
}
function decideWinner() {
  const w = S.me > S.op ? "me" : "op", m = Math.abs(S.me - S.op);
  finish(w, m >= 8 ? "MAJOR DECISION" : "DECISION");
}
function finish(winner, how) {
  if (S.result) return;
  S.winner = winner; S.result = how; S.phase = "ending"; S.timer = 2.6; S.meter = null; meter.style.display = "none"; choiceEl.hidden = true;
  const m = Math.abs(S.me - S.op);
  logIt("Result: " + (winner === "me" ? "Home" : "Away") + " wins by " + how.toLowerCase());
  say((winner === "me" ? "You win" : "Opponent wins") + ": " + how, 2400, winner === "me" ? "#4ADE80" : "#FF4D6D");
  shell.sfx(winner === "me" ? "win" : "lose");
  if (/FALL/.test(how) && !/TECH/.test(how)) shell.sfx("ding");
}
function endGame() {
  S.mode = "over";
  const won = S.winner === "me", st = A.stats();
  const margin = Math.abs(S.me - S.op);
  const tp = teamPts(S.result, margin);
  const stageNo = (ARC && ARC.stage) || 1;
  S.score = S.me * 100 + (won ? 500 : 0) + (/^FALL/.test(S.result) ? 300 : 0) + st.right * 25 + (stageNo - 1) * 250;
  const b = saveBest("wrestling", S.score);
  const bk = bracket(); bk[stageNo] = { won, text: (won ? "W " : "L ") + S.me + "-" + S.op + " " + S.result.toLowerCase() }; try { localStorage.setItem(BKEY, JSON.stringify(bk)); } catch (e) {}
  drawBracket();
  const rows = S.log.slice(-14).map((l) => "<li>" + l.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])) + "</li>").join("");
  document.getElementById("end-card").innerHTML = "<h2>" + (won ? "You win" : "Match lost") + " by " + S.result.toLowerCase() + "</h2>" +
    '<table class="wres"><tr><th></th><th>Home (you)</th><th>Away</th></tr><tr><td>Score</td><td>' + S.me + "</td><td>" + S.op + "</td></tr>" +
    "<tr><td>Stalling calls</td><td>" + S.stallP + "</td><td>" + S.stallO + "</td></tr><tr><td>Penalties</td><td>" + S.penP + "</td><td>" + S.penO + "</td></tr></table>" +
    "<p>Result: <b>" + S.result + "</b>" + (won ? " (dual team points: " + tp + ")" : "") + "</p>" +
    "<p>Takedowns " + S.stats.td + ", escapes " + S.stats.e + ", reversals " + S.stats.r + ", near falls " + S.stats.nf + "</p>" +
    '<div class="bracket">' + document.getElementById("bracket").innerHTML + "</div>" +
    "<p>Score: <b>" + S.score + "</b> (questions correct: " + st.right + " of " + st.asked + ")</p>" +
    '<details><summary>Match log</summary><ol class="wlog">' + rows + "</ol></details>" +
    '<p class="best">Personal best: ' + b + '</p><button class="btn" id="again" type="button">Wrestle again</button> <a class="btn btn--ghost" href="../">All 3D games</a>';
  document.getElementById("end").hidden = false;
  document.getElementById("again").onclick = startGame;
  stam.style.display = "none"; posTag.style.display = "none";
}

/* ---------------- start ---------------- */
function startGame() {
  document.getElementById("title").hidden = true; document.getElementById("end").hidden = true;
  P.userData.singletMat.color.setHex(playerColor()); O.userData.singletMat.color.setHex(oppColor());
  Object.assign(S, { mode: "play", phase: "play", pos: "neutral", period: 1, periodName: "P1", plen: periodLen(), clock: periodLen(), me: 0, op: 0, stamP: 100, stamO: 100, power: 0, log: [],
    angle: 0, dist: 1.5, tie: 0, timer: 0, pause: 1.2, meter: null, oppShot: null, aiT: STG().shotEvery * 0.7, aiMat: 0, idleP: 0, idleO: 0, stallP: 0, stallO: 0, penP: 0, penO: 0,
    nf: null, pin: null, ride: 0, sv: false, tb: null, result: null, winner: null, anim: null, breakdown: false, firstScorer: null, stats: { td: 0, e: 0, r: 0, nf: 0, pins: 0 } });
  S.tossWinner = Math.random() < 0.5 ? "me" : "op";
  setMoveLabels(); shell.clearPressed(); S.camSnap = true;
  stam.style.display = "block"; posTag.style.display = "block";
  logIt("Disk toss: " + (S.tossWinner === "me" ? "Home" : "Away") + " gets the choice for period 2");
  say("Stage " + ((ARC && ARC.stage) || 1) + ": " + (ARC ? ARC.stageName() : "") + ". " + (S.tossWinner === "me" ? "You" : "Opponent") + " won the toss", 1800, "#7EC8E3");
  shell.sfx("ding");
}

/* ---------------- questions ---------------- */
let asking = false;
async function askCase() {
  if (asking || S.mode !== "play" || S.phase !== "play") return; asking = true;
  const r = await A.ask(stageEl, { seconds: 15, moment: "Case file: answer correctly to power your next key moment", reward: "Power charged. It will be used on your next shot, scramble or pin.", miss: "No power charged." });
  asking = false;
  if (r.correct) { S.power = Math.min(2, S.power + 1); }
  shell.clearPressed();
}

/* ---------------- AI ---------------- */
function aiUpdate(dt) {
  const st = STG(), df = DF();
  S.stamO = clamp(S.stamO + dt * 5, 0, 100);
  if (S.oppShot) {
    const o = S.oppShot; o.t -= dt;
    if (o.sprawled) { o.t2 -= dt; if (o.t2 <= 0) { S.oppShot = null; if (o.counter) takedown("me", "sprawl and go-behind"); else { say("Sprawl! Shot stopped", 800, "#4ADE80"); S.pause = 0.6; } } return; }
    if (o.t <= 0) { S.oppShot = null; S.stamO -= 10; if (Math.random() < 0.12) { penalty("op", "pen"); S.pause = 0.8; } else takedown("op", o.kind); }
    return;
  }
  S.aiT -= dt;
  if (S.pos === "neutral") {
    if (S.aiT <= 0) {
      S.aiT = st.shotEvery / df.aggr * rand(0.7, 1.3);
      if (S.stamO > 25) { const kinds = ["single leg", "double leg", "high-crotch"]; S.oppShot = { t: 0.95 * st.react * df.react, kind: kinds[(Math.random() * 3) | 0], sprawled: false }; say("SHOT! Sprawl (Shift)", 800, "#FF4D6D"); shell.sfx("whoosh"); S.idleO = 0; }
    }
    S.idleO += dt;
  } else if (S.pos === "top") {
    /* opponent on bottom works to escape */
    if (S.nf || S.pin) return;
    S.aiT -= dt * 0; 
    if (S.aiT <= 0) {
      S.aiT = (5.5 - st.escape * 3) / df.aggr * rand(0.7, 1.3);
      const r = Math.random();
      if (r < st.escape * df.aggr) { if (Math.random() < 0.3) reversal("op", "switch"); else escape("op", Math.random() < 0.5 ? "stand-up" : "sit-out"); }
      else { S.idleO = 0; }
    }
  } else if (S.pos === "bottom") {
    if (S.nf || S.pin) return;
    if (S.aiT <= 0) {
      S.aiT = (6 - st.ride * 2.5) / df.aggr * rand(0.7, 1.3);
      const r = Math.random();
      if (r < st.ride * df.aggr * 0.55) startOppNearFall();
      else if (r < st.ride * df.aggr * 0.7 && ((ARC && ARC.stage) || 1) > 1) startOppPin();
      else if (r > 0.9) { penalty("op", "pen"); }
    }
  }
}

/* ---------------- input ---------------- */
function handleInput() {
  if (S.phase === "choice") {
    for (const k of ["1", "2", "3"]) if (shell.hit(k)) { if (S.choiceKeys && S.choiceKeys(k)) break; }
    shell.clearPressed(); return;
  }
  if (S.phase !== "play" || S.pause > 0 || S.result) { shell.clearPressed(); return; }
  if (shell.hit("q")) { askCase(); return; }
  const hf = shell.hit("Shift", "x");
  if (hf) {
    if (S.oppShot && !S.oppShot.sprawled) {
      const o = S.oppShot; o.sprawled = true; o.t2 = 0.5; o.counter = Math.random() < 0.55 + (S.power > 0 ? 0.3 : 0);
      if (o.counter && S.power > 0 && Math.random() < 0.5) usePower("counter finished");
      shell.sfx("hit"); S.idleP = 0; return;
    }
    if (S.pin && S.pin.by === "op") { S.pin = null; S.anim = null; escape("me", "fight off the pin"); return; }
    if (S.nf && S.nf.by === "op") { endNearFall(false); if (!S.result) escape("me", "roll through"); return; }
    if (S.pos === "neutral" && !S.meter) { S.tie = 3.0; S.stamP = Math.max(0, S.stamP - 4); S.idleP = 0; shell.sfx("hit"); say("Tie-up", 500, "#7EC8E3"); return; }
  }
  if (S.meter) {
    if (shell.hit("j", "k", "l", " ", "Enter")) { stopMeter(); return; }
  } else if (!S.nf && !S.pin) {
    for (let i = 0; i < 3; i++) if (shell.hit(MKEYS[i])) { if (S.oppShot) return; startMeter(i, "me"); S.idleP = 0; return; }
  } else if (S.pin && S.pin.by === "me") {
    if (shell.hit("j", "k", "l", " ", "Enter")) { S.pin.locked = true; }
  }
  shell.clearPressed();
}

/* ---------------- update ---------------- */
function updatePlay(dt) {
  handleInput();
  if (S.phase === "between") { S.timer -= dt; if (S.timer <= 0) periodChoice(S.period); return; }
  if (S.phase === "ending") { S.timer -= dt; if (S.timer <= 0) endGame(); return; }
  if (S.phase !== "play") return;
  if (pendingRestart && !S.nf && !S.pin) { doPendingRestart(); return; }
  if (S.pause > 0) { S.pause -= dt; return; }
  S.clock -= dt;
  S.stamP = clamp(S.stamP + dt * (S.level ? 3 : 6), 0, 100);
  if (S.tie > 0) S.tie -= dt;
  S.level = shell.down("ArrowDown", "s") && S.pos === "neutral";

  /* movement in neutral */
  if (S.pos === "neutral" && !S.meter) {
    const mv = (shell.down("ArrowRight", "d") ? 1 : 0) - (shell.down("ArrowLeft", "a") ? 1 : 0);
    S.angle += mv * dt * 1.3;
    if (mv) S.idleP = 0;
    const want = S.oppShot ? 0.9 : 1.5 + Math.sin(performance.now() / 1300) * 0.25;
    S.dist += (want - S.dist) * Math.min(1, dt * 2);
  }
  /* meter */
  if (S.meter) {
    const m = S.meter; m.t += dt;
    m.x += m.dir * m.speed * dt; if (m.x >= 1) { m.x = 1; m.dir = -1; } if (m.x <= 0) { m.x = 0; m.dir = 1; }
    if (m.t > m.limit) { S.meter = null; meter.style.display = "none"; resolveMove(m, 0); }
    drawMeter();
  }
  /* near fall */
  if (S.nf) {
    S.nf.t += dt;
    if (S.nf.by === "op" && S.nf.t > 1.2 && S.nf.t - dt <= 1.2) say("Press Shift to fight out", 800, "#F27A1A");
    if (S.nf.t >= S.nf.max || (S.nf.by === "op" && S.nf.t >= S.nf.max * (S.stamP > 40 ? 0.8 : 1))) endNearFall(false);
  }
  /* pin: shoulders held 2 seconds = fall */
  if (S.pin) {
    const p = S.pin; p.t += dt;
    if (p.by === "me") {
      if (!p.locked && p.t > 0.7 && Math.random() < dt * (2.2 + STG().escape * 2)) { S.pin = null; S.anim = null; startNearFall(2.6); S.nf.t = 0.7; }
      else if (p.locked && !p.powered && p.t > 0.9 && Math.random() < dt * STG().escape * 0.8) { S.pin = null; S.anim = null; startNearFall(3.2); S.nf.t = 0.9; }
      else if (p.t >= 2) { S.pin = null; S.stats.pins++; finish("me", "FALL"); }
      else if (!p.powered && S.power > 0 && p.t > 0.3) { p.locked = true; p.powered = true; usePower("pin locked"); }
    } else {
      if (p.t > 0.6 && S.power > 0) { usePower("pin broken"); S.pin = null; S.anim = null; }
      else if (p.t >= 2) { S.pin = null; finish("op", "FALL"); }
    }
  }
  if (S.result) return;
  aiUpdate(dt);
  if (S.result) return;

  /* stalling: no offensive action */
  if (!S.meter && !S.nf && !S.pin) {
    S.idleP += dt;
    const lim = S.pos === "top" ? 11 : 9;
    if (S.idleP > lim) { S.idleP = 0; penalty("me", "stall"); }
  }
  if (S.clock <= 0) { S.clock = 0; endPeriod(); }
}

/* ---------------- placement and animation ---------------- */
const tmpV = new THREE.Vector3();
function placeChars(t) {
  const a = S.angle, cx = Math.sin(a), cz = Math.cos(a);
  const bob = Math.sin(t * 5) * 0.015;
  if (S.mode !== "play") {
    P.position.set(-0.9, 0, 0.2); O.position.set(0.9, 0, -0.2); P.rotation.y = Math.PI / 2; O.rotation.y = -Math.PI / 2;
    return;
  }
  P.rotation.z = 0; O.rotation.z = 0;
  if (S.pos === "neutral") {
    const d = S.dist / 2;
    P.position.set(-cx * d, bob, -cz * d); O.position.set(cx * d, 0, cz * d);
    P.rotation.y = Math.atan2(O.position.x - P.position.x, O.position.z - P.position.z);
    O.rotation.y = P.rotation.y + Math.PI;
  } else {
    const topIsP = S.pos === "top";
    const top = topIsP ? P : O, bot = topIsP ? O : P;
    const pinned = S.anim === "pin" || S.anim === "nf";
    const bx = cx * 0.1, bz = cz * 0.1;
    if (pinned && S.anim === "pin") {
      bot.position.set(bx, 0.05, bz); bot.rotation.y = Math.atan2(cx, cz) + Math.PI / 2;
      top.position.set(bx + cz * 0.45, 0.1, bz - cx * 0.45); top.rotation.y = Math.atan2(bx - top.position.x, bz - top.position.z);
    } else {
      bot.position.set(bx, 0, bz); bot.rotation.y = Math.atan2(cx, cz);
      top.position.set(bx - cx * 0.55, 0.08, bz - cz * 0.55); top.rotation.y = bot.rotation.y;
      if (S.anim === "nf") { bot.rotation.z = Math.sin(t * 6) * 0.05 + 0.6; } else bot.rotation.z = 0;
    }
    if (S.anim !== "nf") bot.rotation.z = 0;
    top.rotation.z = 0;
  }
}
function poses(dt, t) {
  const swing = t * 6;
  if (S.mode !== "play") { applyPose(P, "stance", dt, { armSwing: swing }); applyPose(O, "stance", dt, { armSwing: swing + 1 }); return; }
  let pp = "stance", op = "stance";
  if (S.result) { pp = S.winner === "me" ? "win" : "stance"; op = S.winner === "op" ? "win" : "stance"; }
  else if (S.pos === "neutral") {
    pp = S.meter && S.meter.kind !== "scramble" ? "shot" : S.level ? "low" : S.tie > 0 ? "tie" : "stance";
    op = S.oppShot ? (S.oppShot.sprawled ? "shot" : "shot") : S.tie > 0 ? "tie" : "stance";
    if (S.oppShot && S.oppShot.sprawled) pp = "sprawl";
    if (S.meter && S.meter.kind === "scramble") { pp = "low"; op = "low"; }
  } else if (S.pos === "top") {
    pp = S.anim === "pin" ? "cover" : "top"; op = S.anim === "pin" ? "back" : S.breakdown ? "down" : "bottom";
  } else {
    op = S.anim === "pin" ? "cover" : "top"; pp = S.anim === "pin" ? "back" : "bottom";
  }
  applyPose(P, pp, dt, { armSwing: swing }); applyPose(O, op, dt, { armSwing: swing + 1 });
}
function placeRef(dt, t) {
  const mx = (P.position.x + O.position.x) / 2, mz = (P.position.z + O.position.z) / 2;
  const ang = S.angle + 0.95 + Math.PI + Math.sin(t * 0.3) * 0.45;
  const tx = mx + Math.cos(ang) * 2.6, tz = mz - Math.sin(ang) * 2.6;
  REF.position.x += (tx - REF.position.x) * Math.min(1, dt * 1.5); REF.position.z += (tz - REF.position.z) * Math.min(1, dt * 1.5);
  REF.rotation.y = Math.atan2(mx - REF.position.x, mz - REF.position.z);
  const arm = REF.userData.arm;
  const signal = S.result || S.pause > 0 || S.pin;
  arm.rotation.x += ((signal ? -2.6 : -0.2) - arm.rotation.x) * Math.min(1, dt * 6);
}
function cameraUpdate(dt, t) {
  const portrait = stageEl.clientWidth < stageEl.clientHeight;
  const land = !portrait && stageEl.clientHeight < 520;
  if (S.camSnap) { S.camSnap = false; cam.position.set(0, 3.2, 6.2); }
  if (S.mode !== "play") {
    cam.position.set(Math.sin(t * 0.2) * 7, 3.6, Math.cos(t * 0.2) * 7 + 1); cam.lookAt(0, 1.0, 0); return;
  }
  const mx = (P.position.x + O.position.x) / 2, mz = (P.position.z + O.position.z) / 2;
  const a = S.angle;
  const side = 0.95;
  const close = S.pos !== "neutral";
  const dist = (portrait ? 6.0 : land ? 4.2 : 5.0) - (close ? 0.9 : 0);
  const px = mx + Math.cos(a + side) * dist, pz = mz - Math.sin(a + side) * dist;
  const target = new THREE.Vector3(px, (portrait ? 3.2 : 2.6) - (close ? 0.4 : 0), pz);
  cam.position.lerp(target, 1 - Math.pow(0.01, dt));
  cam.lookAt(mx, 0.9, mz);
}
function hud() {
  if (S.mode !== "play") { shell.setHud(""); return; }
  const qs = A.stats();
  shell.setHud('<span class="h sky">Home ' + S.me + '</span><span class="h">' + S.periodName + " " + fmt(S.clock) + '</span><span class="h org">Away ' + S.op + '</span><span class="h grn">Q ' + qs.right + "/" + qs.asked + "</span>");
  stam.children[0].querySelector("i").style.width = S.stamP + "%";
  stam.children[1].querySelector("i").style.width = S.stamO + "%";
  const pw = stam.querySelector(".pw"); pw.textContent = "Power: " + (S.power ? "x" + S.power : "none"); pw.classList.toggle("on", S.power > 0);
  let pt = S.pos === "neutral" ? "Neutral" : S.pos === "top" ? "You on top" : "You on bottom";
  if (S.nf) pt += " | Near fall " + S.nf.t.toFixed(1) + " s";
  if (S.pin) pt += " | Pin " + S.pin.t.toFixed(1) + " / 2.0 s";
  if (S.oppShot) pt = "SPRAWL! Shift";
  posTag.textContent = pt;
}

function update(dt) {
  const t = performance.now() / 1000;
  if (S.mode === "play") updatePlay(dt);
  placeChars(t); poses(dt, t); placeRef(dt, t); cameraUpdate(dt, t);
  parts.update(dt); drawBoard(); hud();
  if (!S.meter) meter.style.display = "none";
}

A.mountPicker(document.getElementById("acad")).then(() => { drawBracket(); });
document.getElementById("start").onclick = startGame;
drawBracket();
shell.start(update);
