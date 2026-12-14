/* Enhanced graphics layer: real-time 3D drawn in code with three.js (MIT license, copy in ./vendor).
   No images, no fonts, and no requests to other sites. Gameplay, scoring and timing stay in each game's own code;
   this file only draws. Classic mode is the original look. */
import * as THREE from './vendor/three.module.min.js';
const w = window, d = document, KEY = 'fsg-arc-gfx';
const lsGet = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const lsSet = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
let glOK = null;
function supported() {
  if (glOK !== null) return glOK;
  try { const c = d.createElement('canvas'); glOK = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { glOK = false; }
  return glOK;
}
let sessionClassic = false;
function mode() { if (sessionClassic) return 'classic'; return lsGet() === 'classic' || !supported() ? 'classic' : 'enh'; }
const listeners = [];
function setMode(m, auto, note) {
  if (!auto) { lsSet(m); sessionClassic = false; } else if (m === 'classic') sessionClassic = true;
  d.documentElement.classList.toggle('fsg-enh', m === 'enh');
  listeners.forEach(f => { try { f(m, note); } catch (e) {} });
}

/* ---------- seeded random and procedural textures ---------- */
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const texCache = {};
function canvasTex(key, size, paint, rep) {
  if (texCache[key]) return texCache[key];
  const c = d.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); paint(x, size, rng(size + key.length * 7));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (rep) t.repeat.set(rep[0], rep[1]);
  texCache[key] = t; return t;
}
function speckle(x, s, r, n, cols, a0, a1, sz) { for (let i = 0; i < n; i++) { x.globalAlpha = a0 + r() * (a1 - a0); x.fillStyle = cols[Math.floor(r() * cols.length)]; const q = (sz || 2) * (0.5 + r()); x.fillRect(r() * s, r() * s, q, q); } x.globalAlpha = 1; }
const TEX = {
  wood: () => canvasTex('wood', 256, (x, s, r) => { x.fillStyle = '#7a5130'; x.fillRect(0, 0, s, s); for (let p = 0; p < 8; p++) { const y0 = p * s / 8; x.fillStyle = ['#835833', '#6e4729', '#8c6038', '#74502e'][p % 4]; x.fillRect(0, y0, s, s / 8 - 2); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, y0 + s / 8 - 2, s, 2); for (let k = 0; k < 14; k++) { x.strokeStyle = 'rgba(40,20,8,' + (0.08 + r() * 0.12) + ')'; x.beginPath(); const yy = y0 + r() * s / 8; x.moveTo(0, yy); x.bezierCurveTo(s * .3, yy + r() * 6 - 3, s * .6, yy + r() * 6 - 3, s, yy); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect((p * 97) % s, y0, 2, s / 8 - 2); } }),
  concrete: () => canvasTex('concrete', 256, (x, s, r) => { x.fillStyle = '#8d9096'; x.fillRect(0, 0, s, s); speckle(x, s, r, 5000, ['#6f7378', '#a5a8ad', '#7d8085', '#b9bbbf'], .2, .6, 2); }),
  asphalt: () => canvasTex('asphalt', 256, (x, s, r) => { x.fillStyle = '#2c2f33'; x.fillRect(0, 0, s, s); speckle(x, s, r, 7000, ['#3d4146', '#1f2124', '#55595e', '#26292c'], .3, .8, 2); }),
  grass: () => canvasTex('grass', 256, (x, s, r) => { x.fillStyle = '#3e7a3a'; x.fillRect(0, 0, s, s); for (let i = 0; i < 4000; i++) { x.strokeStyle = ['#4f9446', '#336b30', '#5aa24f', '#2c5e2a'][Math.floor(r() * 4)]; x.globalAlpha = .7; const a = r() * s, b = r() * s; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r() * 2 - 1, b - 3 - r() * 4); x.stroke(); } x.globalAlpha = 1; }),
  tile: () => canvasTex('tile', 256, (x, s, r) => { x.fillStyle = '#c9d3dc'; x.fillRect(0, 0, s, s); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = 'hsl(205,14%,' + (78 + r() * 8) + '%)'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } speckle(x, s, r, 1500, ['#ffffff', '#9aa5ae'], .1, .3, 1.5); }),
  marble: () => canvasTex('marble', 256, (x, s, r) => { x.fillStyle = '#e9e5de'; x.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(120,110,100,' + (0.08 + r() * 0.18) + ')'; x.lineWidth = .5 + r() * 2; x.beginPath(); let a = r() * s, b = 0; x.moveTo(a, b); while (b < s) { a += r() * 30 - 15; b += 10 + r() * 20; x.lineTo(a, b); } x.stroke(); } x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; x.strokeRect(0, 0, s, s); }),
  carpet: (hue) => canvasTex('carpet' + hue, 128, (x, s, r) => { x.fillStyle = 'hsl(' + hue + ',35%,32%)'; x.fillRect(0, 0, s, s); speckle(x, s, r, 3000, ['hsl(' + hue + ',35%,24%)', 'hsl(' + hue + ',40%,40%)'], .3, .7, 1.5); }),
  wall: (hue, l) => canvasTex('wall' + hue + '-' + l, 256, (x, s, r) => { x.fillStyle = 'hsl(' + hue + ',25%,' + l + '%)'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 32) { x.fillStyle = 'hsla(' + hue + ',25%,' + (l + 6) + '%,.5)'; x.fillRect(i, 0, 12, s); } speckle(x, s, r, 1500, ['#fff', '#000'], .02, .06, 2); }),
  brick: () => canvasTex('brick', 256, (x, s, r) => { x.fillStyle = '#9a9187'; x.fillRect(0, 0, s, s); for (let row = 0; row < 8; row++) for (let k = -1; k < 5; k++) { x.fillStyle = 'hsl(' + (8 + r() * 10) + ',' + (40 + r() * 15) + '%,' + (34 + r() * 10) + '%)'; x.fillRect(k * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28); } speckle(x, s, r, 2500, ['#000', '#fff'], .05, .15, 2); }),
  siding: () => canvasTex('siding', 128, (x, s, r) => { x.fillStyle = '#e4d8bd'; x.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 16) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, y + 13, s, 3); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, y, s, 2); } }),
  shingle: () => canvasTex('shingle', 128, (x, s, r) => { x.fillStyle = '#5b3a2e'; x.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 16) for (let k = 0; k < 9; k++) { x.fillStyle = 'hsl(12,' + (25 + r() * 15) + '%,' + (20 + r() * 12) + '%)'; x.fillRect(k * 16 + (y / 16 % 2) * 8, y, 15, 15); } }),
  metal: () => canvasTex('metal', 128, (x, s, r) => { x.fillStyle = '#9aa3ad'; x.fillRect(0, 0, s, s); for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(255,255,255,' + r() * .15 + ')'; x.fillRect(0, r() * s, s, 1); x.fillStyle = 'rgba(0,0,0,' + r() * .1 + ')'; x.fillRect(0, r() * s, s, 1); } }),
  cardboard: () => canvasTex('cardboard', 128, (x, s, r) => { x.fillStyle = '#b98d5a'; x.fillRect(0, 0, s, s); for (let i = 0; i < s; i += 4) { x.fillStyle = 'rgba(80,50,20,' + (0.04 + r() * 0.06) + ')'; x.fillRect(i, 0, 2, s); } speckle(x, s, r, 800, ['#8a6236', '#d4ad7c'], .2, .5, 1.5); }),
  belt: () => canvasTex('belt', 128, (x, s, r) => { x.fillStyle = '#1c1d22'; x.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 16) { x.fillStyle = '#2a2c33'; x.fillRect(0, y, s, 6); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(0, y, s, 1); } speckle(x, s, r, 600, ['#000', '#3a3c44'], .3, .6, 1.5); }),
  paper: () => canvasTex('paper', 128, (x, s, r) => { x.fillStyle = '#efe9dc'; x.fillRect(0, 0, s, s); speckle(x, s, r, 1500, ['#d9d1bf', '#fffaf0'], .2, .5, 1.5); }),
  felt: () => canvasTex('felt', 128, (x, s, r) => { x.fillStyle = '#1f3d33'; x.fillRect(0, 0, s, s); speckle(x, s, r, 3000, ['#18322a', '#2a5144'], .3, .7, 1.5); }),
  dot: () => canvasTex('dot', 64, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); })
};

/* fingerprint-like ridge texture for title screens (procedural, not a real print) */
TEX.print = (seed, type) => canvasTex('print' + seed + (type || ''), 256, (x, s, r) => {
  x.fillStyle = '#efe9dc'; x.fillRect(0, 0, s, s); x.save(); x.beginPath(); x.ellipse(s / 2, s / 2, s * .36, s * .46, 0, 0, 7); x.clip();
  x.strokeStyle = '#1d1a2a'; x.lineWidth = 3.2; const cx = s / 2 + (r() - .5) * 20, cy = s * .52;
  for (let k = 1; k < 26; k++) { x.beginPath(); const R = k * 6.2; if (type === 'arch') { x.moveTo(0, cy + k * 9 - 120); x.bezierCurveTo(s * .35, cy + k * 9 - 170, s * .65, cy + k * 9 - 170, s, cy + k * 9 - 120); } else if (type === 'loop') { x.moveTo(cx + R, s); x.lineTo(cx + R, cy); x.arc(cx, cy, R, 0, Math.PI, true); x.lineTo(cx - R, s); } else { for (let a = 0; a <= 6.3; a += .08) { const rr = R + Math.sin(a * 3 + k) * 1.2 + a * .6; const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 1.15; a ? x.lineTo(px, py) : x.moveTo(px, py); } } x.stroke(); }
  x.restore(); });

function rep(t, a, b) { const c = t.clone(); c.needsUpdate = true; c.repeat.set(a, b); return c; }
function textTex(str, o) {
  o = o || {}; const c = d.createElement('canvas'), W = o.w || 256, H = o.h || 128; c.width = W; c.height = H; const x = c.getContext('2d');
  if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
  x.fillStyle = o.color || '#111'; x.font = (o.weight || 800) + ' ' + (o.size || 80) + 'px system-ui,"Segoe UI",Roboto,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(str, W / 2, H / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- geometry helpers ---------- */
const matCache = {};
function mat(color, o) {
  o = o || {}; const k = color + JSON.stringify(Object.keys(o).map(q => [q, o[q] && o[q].uuid ? o[q].uuid : o[q]]));
  if (matCache[k]) return matCache[k];
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(color), roughness: 0.7, metalness: 0.05 }, o));
  return (matCache[k] = m);
}
function glow(color, i) { return mat(color, { emissive: new THREE.Color(color), emissiveIntensity: i == null ? 1 : i, roughness: .4 }); }
function rboxGeo(w2, h2, dp, r) {
  r = Math.min(r, w2 / 2 - .01, h2 / 2 - .01, dp / 2 - .01); const s = new THREE.Shape(), x = -w2 / 2 + r, y = -h2 / 2 + r, W2 = w2 - 2 * r, H2 = h2 - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W2, y - r); s.quadraticCurveTo(x + W2 + r, y - r, x + W2 + r, y); s.lineTo(x + W2 + r, y + H2); s.quadraticCurveTo(x + W2 + r, y + H2 + r, x + W2, y + H2 + r); s.lineTo(x, y + H2 + r); s.quadraticCurveTo(x - r, y + H2 + r, x - r, y + H2); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, dp - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * .9, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -(dp - 2 * r) / 2); g.computeVertexNormals();
  const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pa.getX(i) + w2 / 2) / w2, (pa.getY(i) + h2 / 2) / h2); uv.needsUpdate = true; return g;
}
function mesh(geo, m, x, y, z, parent, shadow) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (shadow !== false) { o.castShadow = true; o.receiveShadow = true; } if (parent) parent.add(o); return o; }
function box(w2, h2, dp, m, x, y, z, parent) { return mesh(new THREE.BoxGeometry(w2, h2, dp), typeof m === 'string' ? mat(m) : m, x, y, z, parent); }
function rbox(w2, h2, dp, r, m, x, y, z, parent) { return mesh(rboxGeo(w2, h2, dp, r), typeof m === 'string' ? mat(m) : m, x, y, z, parent); }
function cyl(rt, rb, h2, m, x, y, z, parent, seg) { return mesh(new THREE.CylinderGeometry(rt, rb, h2, seg || 16), typeof m === 'string' ? mat(m) : m, x, y, z, parent); }
function sph(r, m, x, y, z, parent) { return mesh(new THREE.SphereGeometry(r, 16, 12), typeof m === 'string' ? mat(m) : m, x, y, z, parent); }

/* ---------- particles ---------- */
class Particles {
  constructor(scene, n) {
    this.n = n; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.i = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3));
    this.g = g; this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 7, map: TEX.dot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    this.pts.frustumCulled = false; scene.add(this.pts); for (let k = 0; k < n; k++) this.p[k * 3 + 2] = -1e5;
  }
  emit(pos, color, n, sp, up) {
    const col = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const j = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, b = Math.random() * 3.14, v = (sp || 90) * (.4 + Math.random() * .8);
      this.p[j * 3] = pos.x; this.p[j * 3 + 1] = pos.y; this.p[j * 3 + 2] = pos.z;
      this.v[j * 3] = Math.cos(a) * Math.sin(b) * v; this.v[j * 3 + 1] = Math.abs(Math.cos(b)) * v * .6 + (up || 40); this.v[j * 3 + 2] = Math.sin(a) * Math.sin(b) * v * .5 + 30;
      this.max[j] = this.life[j] = .5 + Math.random() * .6; this.c[j * 3] = col.r; this.c[j * 3 + 1] = col.g; this.c[j * 3 + 2] = col.b;
    }
  }
  update(dt) {
    for (let j = 0; j < this.n; j++) {
      if (this.life[j] <= 0) continue; this.life[j] -= dt; const k = j * 3;
      if (this.life[j] <= 0) { this.p[k + 2] = -1e5; continue; }
      this.v[k + 1] -= 160 * dt; this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt;
      const f = Math.min(1, this.life[j] / this.max[j] * 1.6); this.c[k] *= .985 + .015 * f; this.c[k + 1] *= .985 + .015 * f; this.c[k + 2] *= .985 + .015 * f;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true;
  }
}
function dust(scene, n, bx, by, bz, color) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * bx; p[i * 3 + 1] = (Math.random() - .5) * by; p[i * 3 + 2] = (Math.random() - .5) * bz; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, map: TEX.dot(), color: color || 0xfff2d0, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.userData.tick = (t) => { pts.rotation.y = t * .03; pts.position.y = Math.sin(t * .3) * 4; };
  scene.add(pts); return pts;
}

/* ---------- renderer factory ---------- */
function makeRenderer(canvas, alpha) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !!alpha, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  r.setPixelRatio(Math.min(w.devicePixelRatio || 1, 1.25)); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; return r;
}
function keyLight(scene, x, y, z, i, size) {
  const L = new THREE.DirectionalLight(0xfff1dc, i || 2.2); L.position.set(x, y, z); L.castShadow = true; L.shadow.mapSize.set(1024, 1024);
  const s = size || 260; Object.assign(L.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 2000 }); L.shadow.bias = -0.0008; L.shadow.normalBias = 0.6; scene.add(L); scene.add(L.target); return L;
}

/* ---------- arcade host: 3D layer behind the game's 2D canvas ---------- */
const SKINS = {};
function skin(id, factory) { SKINS[id] = factory; w.dispatchEvent(new Event('fsg3d-skin')); }
function arcade(cv, W, H, id) {
  if (!SKINS[id] || !supported()) return null;
  const gl = d.createElement('canvas'); gl.className = 'arc-gl'; gl.setAttribute('aria-hidden', 'true');
  cv.parentNode.insertBefore(gl, cv);
  let renderer; try { renderer = makeRenderer(gl); } catch (e) { gl.remove(); return null; }
  const scene = new THREE.Scene(), FOV = 46, Z0 = (H / 2) / Math.tan(FOV / 2 * Math.PI / 180);
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 20, 5000); camera.position.set(0, 0, Z0);
  const P = (gx, gy, z) => new THREE.Vector3(gx - W / 2, H / 2 - gy, z || 0);
  const parts = new Particles(scene, 500);
  const host = { THREE, scene, camera, renderer, W, H, Z0, P, parts, lost: false, tex: TEX, mat, glow, box, rbox, cyl, sph, mesh, rboxGeo, textTex, rep, keyLight, dust };
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); host.lost = true; });
  const sk = SKINS[id](host);
  let lw = 0, lh = 0, camMode = '';
  host.burst = (gx, gy, color, n) => parts.emit(P(gx, gy, 12), color || '#FFD23F', Math.min(40, n || 14), 110);
  host.show = on => { gl.style.display = on ? 'block' : 'none'; cv.style.background = on ? 'transparent' : ''; };
  host.frame = (g, m, t, dt) => {
    if (host.lost) return false;
    const cw = cv.offsetWidth, ch = cv.offsetHeight;
    if (cw !== lw || ch !== lh) { lw = cw; lh = ch; renderer.setSize(cw, ch, false); }
    gl.style.left = cv.offsetLeft + 'px'; gl.style.top = cv.offsetTop + 'px'; gl.style.width = cw + 'px'; gl.style.height = ch + 'px';
    const play = m === 'play' || m === 'pause' || m === 'over';
    if (play) { camera.position.set(0, 0, Z0); camera.lookAt(0, 0, 0); }
    else { const a = Math.sin(t * .3) * .38; camera.position.set(Math.sin(a) * Z0 * 1.05, -60 + Math.sin(t * .2) * 25, Math.cos(a) * Z0 * 1.05); camera.lookAt(0, 10, -40); }
    try { sk.update(g, g.S, m, t, dt, play); } catch (e) { if (!host.err) { host.err = 1; console.warn('3D skin', e); } }
    parts.update(dt);
    scene.traverse(o => { if (o.userData.tick) o.userData.tick(t, dt); });
    renderer.render(scene, camera); return true;
  };
  return host;
}

/* ---------- shared quiz room (crime-scene-sweep, minutiae-match, spatter-angle) ---------- */
const BX = [[6, 208], [122, 208], [6, 256], [122, 256]];
function quizRoom(h, o) {
  o = o || {}; const { scene, P } = h, T = THREE;
  scene.background = new T.Color(o.bg || 0x0b1020); scene.fog = new T.Fog(o.bg || 0x0b1020, 700, 1500);
  scene.add(new T.HemisphereLight(0xbfd8ff, 0x201820, .9));
  const L = keyLight(scene, -140, 260, 520, 2.4, 260);
  const wall = box(900, 700, 10, mat('#ffffff', { map: rep(o.wallTex || TEX.tile(), 6, 5), roughness: .9 }), 0, 0, -160, scene); wall.castShadow = false;
  const desk = box(560, 18, 340, mat('#ffffff', { map: rep(o.deskTex || TEX.wood(), 3, 2), roughness: .55 }), 0, -175, -40, scene);
  const lamp = new T.SpotLight(o.lamp || 0x9fe8ff, 60000, 1400, .5, .6, 2); lamp.position.set(160, 260, 300); lamp.target.position.set(0, 20, -40); scene.add(lamp, lamp.target);
  const exhibit = new T.Group(); scene.add(exhibit);
  const frame = rbox(236, 156, 10, 4, mat('#b8c2cc', { map: TEX.metal(), metalness: .7, roughness: .35 }), 0, 0, -9, exhibit);
  const panel = box(226, 146, 2, glow('#0d1a33', .55), 0, 0, -3.5, exhibit); panel.receiveShadow = true;
  exhibit.position.copy(P(120, 121, 0));
  const keys = BX.map(b => { const k = rbox(110, 42, 12, 6, mat('#1a2446', { roughness: .35, metalness: .2, emissive: new T.Color('#000000') }).clone(), 0, 0, -7, scene); k.position.copy(P(b[0] + 56, b[1] + 22, -7)); k.userData.base = k.position.z; return k; });
  const timer = box(240, 4, 4, glow('#2EE6FF', 1.6).clone(), 0, 0, -2, scene); timer.position.copy(P(120, 316, -2)); timer.castShadow = false;
  const motes = dust(scene, 160, 500, 400, 300);
  const C = { on: new T.Color('#2a6cff'), good: new T.Color('#1fbf4c'), bad: new T.Color('#d0283b'), off: new T.Color('#1a2446'), dim: new T.Color('#000000') };
  function setKeys(S, play, t) {
    const q = S && S.q, show = play && q && (S.ph === 'ask' || S.ph === 'rev') && q.opts && q.opts.length;
    keys.forEach((k, j) => {
      const vis = !!(show && j < q.opts.length); k.visible = vis; if (!vis) return;
      let st = S.ph === 'rev' ? (j === q.ans ? 'good' : (j === S.pick ? 'bad' : '')) : (j === S.sel ? 'on' : '');
      const m = k.material; m.color.copy(st ? C[st] : C.off); m.emissive.copy(st ? C[st] : C.dim); m.emissiveIntensity = st === 'on' ? .45 + .25 * Math.sin(t * 6) : st ? .7 : 0;
      k.position.z += ((st === 'on' ? 6 : st === 'good' ? 10 : 0) - 7 - k.position.z) * .25;
    });
    const f = show && S.ph === 'ask' ? Math.max(0, 1 - S.t / q.lim) : 0; timer.visible = f > 0; timer.scale.x = Math.max(.001, f); timer.position.x = -120 + 120 * f;
    timer.material.color.set(f < .3 ? '#FF3B3B' : '#2EE6FF'); timer.material.emissive.set(f < .3 ? '#FF3B3B' : '#2EE6FF');
  }
  return { L, lamp, wall, desk, exhibit, keys, timer, motes, setKeys, panel };
}

/* ---------- dioramas for the story games (case-file, crime-scene-detective) ---------- */
function sceneType(key, hint, setting) {
  const ks = (key || '').toLowerCase();
  if (setting && (ks !== 'lab' || /fictional case/i.test(hint || ''))) { const st = String(setting).toLowerCase(); if (/park|hit-and-run|hit and run|vehicle|car\b/.test(st)) return 'parking'; if (/museum|artifact|gallery|trophy/.test(st)) return 'museum'; if (/office|arson|fire|vandal/.test(st)) return 'office'; }
  const s = ((key || '') + ' ' + (hint || '')).toLowerCase();
  const rules = [['parking', /parking|garage|lot\b|hit-and-run|hit and run|vehicle|car\b|driver|bumper|skid|traffic|road|intersection/],
    ['museum', /museum|gallery|exhibit|artifact|display case|trophy|statue|curator|antique/], ['office', /office|desk|cubicle|arson|vandal|workplace|copier|business|store|shop|warehouse|fire\b|smoke/],
    ['lab', /\blab|laborator|microscope|analysis|results|chromatograph|test/], ['yard', /yard|garden|grass|outside|outdoor|footprint|mud|fence|park\b|field|trail/],
    ['door', /door|window|entry|lock|pry|forced|glass/], ['room', /bedroom|room|kitchen|living|hall|inside|interior|apartment|house interior|closet|basement|attic|bathroom/],
    ['house', /street|arriv|house|home|porch|lane|neighbo|scene|brief|case/]];
  const kk = (key || '').toLowerCase().trim();
  for (const [k] of rules) if (kk === k) return k;
  if (kk) for (const [k, re] of rules) if (re.test(kk)) return k;
  const hh = (hint || '').toLowerCase();
  for (const [k, re] of rules) if (re.test(hh)) return k;
  return 'house';
}
const DIO = {};
function marker(n, x, z, parent) { const g = new THREE.Group(); const m = mat('#ffd21a', { roughness: .45 }); const geo = new THREE.ConeGeometry(5, 9, 3); geo.rotateY(Math.PI / 6); const c = mesh(geo, m, 0, 4.5, 0, g); const t = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: textTex(String(n), { w: 64, h: 64, size: 50, bg: '#ffd21a' }) })); t.position.set(0, 4, 2.6); t.rotation.x = -.5; g.add(t); g.position.set(x, 0, z); parent.add(g); return g; }
function tape(parent, pts, y) { const m = mat('#ffd21a', { emissive: new THREE.Color('#5a4a00'), roughness: .6 }); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); const s = box(L, 1.6, .3, m, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, parent); s.rotation.y = -Math.atan2(dz, dx); } pts.forEach(p => cyl(.6, .6, y + 2, '#333', p[0], (y + 2) / 2, p[1], parent, 6)); }
function car(parent, x, z, col, rot, lights) {
  const g = new THREE.Group(); const body = mat(col, { metalness: .5, roughness: .3 });
  rbox(40, 9, 18, 3, body, 0, 7, 0, g); rbox(22, 8, 16, 3, body, -2, 15, 0, g); box(20, 6, 16.4, mat('#9fd0ff', { metalness: .9, roughness: .1, transparent: true, opacity: .8 }), -2, 15.5, 0, g);
  [[-13, 9], [13, 9], [-13, -9], [13, -9]].forEach(p => { const wh = cyl(4, 4, 3, '#111', p[0], 4, p[1], g, 14); wh.rotation.x = Math.PI / 2; });
  box(1, 2.5, 4, glow('#fff6c0', 2), 20.2, 8, 5, g); box(1, 2.5, 4, glow('#fff6c0', 2), 20.2, 8, -5, g); box(1, 2.5, 4, glow('#ff2a2a', 1.5), -20.2, 8, 5, g); box(1, 2.5, 4, glow('#ff2a2a', 1.5), -20.2, 8, -5, g);
  if (lights) { const r = box(4, 2, 5, glow('#ff2030', 3).clone(), -2, 20, -3, g), b = box(4, 2, 5, glow('#2050ff', 3).clone(), -2, 20, 3, g); const pr = new THREE.PointLight(0xff2030, 0, 160, 2), pb = new THREE.PointLight(0x3060ff, 0, 160, 2); pr.position.set(-2, 26, -8); pb.position.set(-2, 26, 8); g.add(pr, pb);
    g.userData.tick = t => { const on = Math.floor(t * 4) % 2; pr.intensity = on ? 900 : 60; pb.intensity = on ? 60 : 900; r.material.emissiveIntensity = on ? 4 : .3; b.material.emissiveIntensity = on ? .3 : 4; }; }
  g.position.set(x, 0, z); g.rotation.y = rot || 0; parent.add(g); return g;
}
function tree(parent, x, z, s) { s = s || 1; cyl(1.6 * s, 2.2 * s, 14 * s, '#5a3a22', x, 7 * s, z, parent, 8); const f = mat('#2f6e34', { roughness: .9, flatShading: true }); mesh(new THREE.IcosahedronGeometry(10 * s, 0), f, x, 20 * s, z, parent); mesh(new THREE.IcosahedronGeometry(7 * s, 0), f, x + 4 * s, 27 * s, z - 2, parent); }
function houseBody(parent, x, z, wd, ht, dp) {
  const g = new THREE.Group(); box(wd, ht, dp, mat('#ffffff', { map: rep(TEX.siding(), wd / 30, ht / 30) }), 0, ht / 2, 0, g);
  const roof = new THREE.Shape(); roof.moveTo(-wd / 2 - 4, 0); roof.lineTo(0, ht * .55); roof.lineTo(wd / 2 + 4, 0); roof.lineTo(-wd / 2 - 4, 0);
  const rg = new THREE.ExtrudeGeometry(roof, { depth: dp + 8, bevelEnabled: false }); rg.translate(0, 0, -(dp + 8) / 2); mesh(rg, mat('#ffffff', { map: rep(TEX.shingle(), 3, 2), roughness: .85 }), 0, ht, 0, g);
  g.position.set(x, 0, z); parent.add(g); return g;
}
function windowPane(parent, x, y, z, w2, h2, lit, rotY) { const g = new THREE.Group(); box(w2 + 2, h2 + 2, 1, '#f4efe6', 0, 0, 0, g); box(w2, h2, 1.4, lit ? glow('#ffd98a', 1.4) : mat('#8fc3e6', { metalness: .6, roughness: .15 }), 0, 0, .2, g); box(.8, h2, 1.8, '#f4efe6', 0, 0, .3, g); box(w2, .8, 1.8, '#f4efe6', 0, 0, .3, g); g.position.set(x, y, z); g.rotation.y = rotY || 0; parent.add(g); return g; }
function person(parent, x, z, shirt, rot, cap) { const g = new THREE.Group(); const sk = mat('#c99a74', { roughness: .8 }); cyl(2.6, 3, 10, mat(shirt), 0, 13, 0, g, 10); sph(2.6, sk, 0, 21, 0, g); cyl(1.1, 1.1, 8, '#2b3242', -1.3, 4, 0, g, 6); cyl(1.1, 1.1, 8, '#2b3242', 1.3, 4, 0, g, 6); if (cap) cyl(2.8, 2.8, 1.4, cap, 0, 23.2, 0, g, 10); g.position.set(x, 0, z); g.rotation.y = rot || 0; parent.add(g); g.userData.tick = t => { g.children[1].position.y = 21 + Math.sin(t * 2 + x) * .25; }; return g; }
function rain(parent, n) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 300, y = Math.random() * 160, z = (Math.random() - .5) * 200; p.set([x, y, z, x - .6, y - 5, z], i * 6); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const L = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xa8c8ff, transparent: true, opacity: .35 })); L.userData.tick = (t, dt) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= 160 * dt; if (a[i + 1] < 0) a[i + 1] += 160; } g.attributes.position.needsUpdate = true; }; parent.add(L); return L; }
const BUILD = {
  house(s, R) { s.background = new THREE.Color('#1b2340'); s.fog = new THREE.Fog('#1b2340', 220, 520);
    box(600, 2, 400, mat('#ffffff', { map: rep(TEX.grass(), 14, 10) }), 0, -1, 0, s); box(600, 1, 40, mat('#ffffff', { map: rep(TEX.asphalt(), 10, 1) }), 0, .2, 70, s); box(14, 1.2, 70, mat('#ffffff', { map: rep(TEX.concrete(), 1, 4) }), -8, .4, 30, s);
    const h = houseBody(s, 0, -10, 90, 34, 50); windowPane(h, -26, 20, 25.5, 14, 11, true); windowPane(h, 26, 20, 25.5, 14, 11, true); box(12, 22, 1.5, '#6b4226', -8, 11, 25.6, h); box(30, 2, 12, '#9a8f84', -8, 1, 31, h);
    tape(s, [[-70, 50], [-70, 10], [70, 10], [70, 50]], 9); car(s, 60, 72, '#f2f4f8', Math.PI, true); person(s, -30, 46, '#1f3a8a', .3, '#14214a'); tree(s, -80, -30, 1.4); tree(s, 95, -40, 1.2); tree(s, -110, 20, 1);
    const lamp = cyl(1.2, 1.5, 46, '#3a3f48', -60, 23, 60, s, 8); const pl = new THREE.PointLight(0xffd59a, 1800, 200, 2); pl.position.set(-60, 47, 60); s.add(pl); sph(2.8, glow('#ffe2a8', 3), -60, 47, 60, s);
    R.cam = [[-40, 70, 190], [40, 60, 180], [0, 12, 0]]; },
  yard(s, R) { s.background = new THREE.Color('#5d6b80'); s.fog = new THREE.Fog('#5d6b80', 180, 460);
    box(600, 2, 400, mat('#ffffff', { map: rep(TEX.grass(), 14, 10) }), 0, -1, 0, s); const mud = box(40, .6, 110, mat('#5a3b22', { roughness: 1 }), 0, .3, 20, s);
    for (let i = 0; i < 7; i++) { const f = box(5, .4, 11, '#2e1b0f', (i % 2 ? 6 : -6) + Math.sin(i) * 2, .7, 60 - i * 17, s); f.rotation.y = .1; }
    const h = houseBody(s, 0, -60, 120, 34, 40); windowPane(h, 30, 20, 20.5, 16, 12, false); box(13, 22, 1.5, '#6b4226', -20, 11, 20.6, h);
    for (let x = -150; x <= 150; x += 12) { box(4, 26, 2, '#cdbb9a', x, 13, 100, s); } box(300, 3, 1.5, '#b8a582', 0, 20, 99, s); box(300, 3, 1.5, '#b8a582', 0, 8, 99, s);
    marker(1, 8, 44, s); marker(2, -4, 10, s); marker(3, 34, -16, s); tree(s, -90, 10, 1.3); tree(s, 100, 40, 1.1); rain(s, 700);
    R.cam = [[-80, 60, 170], [60, 50, 160], [0, 6, 10]]; },
  door(s, R) { s.background = new THREE.Color('#1a1f2b');
    box(300, 2, 200, mat('#ffffff', { map: rep(TEX.concrete(), 6, 4) }), 0, -1, 0, s); box(300, 160, 4, mat('#ffffff', { map: rep(TEX.siding(), 8, 5) }), 0, 80, -40, s);
    box(46, 86, 6, '#efe7d6', 0, 43, -37, s); const door = box(38, 80, 3, mat('#7a4a2a', { roughness: .6 }), 0, 40, -33, s); door.rotation.y = -.25; door.position.x = 4;
    windowPane(s, 0, 62, -31, 22, 18, false); for (let i = 0; i < 4; i++) box(1.5, 6, 1, '#d8d8d8', 16 + (i % 2), 38 + i * 4, -30, s);
    box(10, 3, 10, '#c9c9c9', 14, 1.5, -10, s); marker(1, -18, 6, s); marker(2, 16, 14, s); person(s, -46, 20, '#f0f0f0', .7, '#2d6cdf');
    const fl = new THREE.SpotLight(0xfff4d6, 26000, 400, .35, .5, 2); fl.position.set(-60, 60, 120); fl.target.position.set(10, 40, -30); s.add(fl, fl.target);
    R.cam = [[-50, 50, 130], [40, 40, 120], [0, 35, -30]]; },
  room(s, R) { s.background = new THREE.Color('#2a2238');
    box(240, 2, 180, mat('#ffffff', { map: rep(TEX.wood(), 4, 3) }), 0, -1, 0, s); box(240, 110, 4, mat('#ffffff', { map: rep(TEX.wall(270, 62), 4, 2) }), 0, 55, -90, s); box(4, 110, 180, mat('#ffffff', { map: rep(TEX.wall(270, 58), 3, 2) }), -120, 55, 0, s);
    box(90, 2, 60, mat('#ffffff', { map: TEX.carpet(220) }), 10, .2, 10, s);
    rbox(70, 16, 50, 3, '#5a6ad8', -60, 10, -50, s); rbox(70, 26, 6, 2, '#6b4226', -60, 18, -76, s); rbox(22, 6, 16, 3, '#ffffff', -78, 21, -60, s); rbox(22, 6, 16, 3, '#ffffff', -50, 21, -60, s);
    rbox(56, 34, 22, 2, '#8a5a2b', 60, 17, -76, s); for (let i = 0; i < 3; i++) box(50, 8, 1, '#7a4a20', 60, 8 + i * 10, -64.6, s);
    const jb = rbox(16, 6, 10, 1.5, '#d9a02b', 54, 37, -76, s); const lid = box(16, 1.4, 10, '#e8b84b', 54, 43, -82, s); lid.rotation.x = -1.1;
    windowPane(s, 20, 64, -87.5, 36, 28, false); const lamp = new THREE.PointLight(0xffd8a0, 2600, 260, 2); lamp.position.set(80, 70, -60); s.add(lamp); cyl(4, 6, 8, glow('#ffe6b0', 1.5), 80, 42, -76, s, 12);
    marker(1, 40, -40, s); marker(2, 0, 10, s); marker(3, -30, -20, s);
    R.cam = [[-30, 80, 150], [50, 70, 140], [0, 20, -30]]; },
  lab(s, R) { s.background = new THREE.Color('#dfe6ee'); s.fog = new THREE.Fog('#dfe6ee', 260, 520);
    box(300, 2, 200, mat('#ffffff', { map: rep(TEX.tile(), 6, 4), roughness: .35 }), 0, -1, 0, s); box(300, 140, 4, mat('#ffffff', { map: rep(TEX.wall(205, 84), 5, 3) }), 0, 70, -80, s);
    for (const x of [-60, 60]) { rbox(110, 4, 40, 1, '#2e3a5c', x, 34, -40, s); box(104, 32, 36, '#c9d1da', x, 16, -40, s); }
    const mic = new THREE.Group(); cyl(7, 8, 3, '#222', 0, 1.5, 0, mic); box(3, 22, 3, '#ddd', -3, 12, 0, mic); const tube = cyl(2.6, 2.6, 16, '#eee', 2, 20, 0, mic); tube.rotation.z = .5; cyl(5, 5, 1.5, '#333', 3, 10, 0, mic); mic.position.set(-75, 36, -40); s.add(mic);
    rbox(30, 20, 3, 1, '#20242c', -30, 50, -50, s); box(26, 16, 1, glow('#2EE6FF', 1.2), -30, 50, -48.3, s);
    const cols = ['#35B26B', '#F27A1A', '#BB0000', '#4d7cfe', '#b55dde']; cols.forEach((c, i) => { cyl(3, 3, 12 + i * 2, mat(c, { transparent: true, opacity: .8, roughness: .1 }), 40 + i * 9, 42 + i, -46, s, 12); });
    for (let i = 0; i < 3; i++) box(120, 2, 16, '#9aa3ad', 0, 80 + i * 18, -72, s);
    person(s, 20, 0, '#f6f6f6', -.4); R.cam = [[-60, 70, 150], [60, 60, 140], [0, 34, -30]]; },
  parking(s, R) { s.background = new THREE.Color('#121a30'); s.fog = new THREE.Fog('#121a30', 220, 520);
    box(500, 2, 360, mat('#ffffff', { map: rep(TEX.asphalt(), 10, 8), roughness: .85 }), 0, -1, 0, s);
    for (let i = -4; i <= 4; i++) { box(1.6, .3, 50, glow('#f2f2f2', .25), i * 34, .2, -50, s); box(1.6, .3, 50, glow('#f2f2f2', .25), i * 34, .2, 60, s); }
    car(s, -51, -50, '#c0392b', Math.PI / 2); car(s, 17, -50, '#2c3e50', Math.PI / 2); car(s, 85, -54, '#d6d9de', Math.PI / 2); car(s, -17, 62, '#27ae60', -Math.PI / 2); car(s, 140, 20, '#f2f4f8', .3, true);
    for (let i = 0; i < 5; i++) { const sk = box(24, .3, 2.2, '#121212', -40 + i * 4, .25, 6 + i * 2.6, s); sk.rotation.y = .3; }
    [[-90, 10], [30, 14]].forEach(([x, z]) => { cyl(1, 4, 9, '#ff6a1a', x, 4.5, z, s, 12); box(8, .8, 8, '#ff6a1a', x, .4, z, s); });
    box(3, .6, 2, '#b8c4cc', -18, .3, 12, s); marker(1, -18, 18, s); marker(2, -36, 4, s); person(s, 100, 30, '#1f3a8a', -.8, '#14214a');
    for (const [x, z] of [[-120, 0], [70, 0]]) { cyl(1.2, 1.6, 60, '#3a3f48', x, 30, z, s, 8); box(14, 2, 6, '#3a3f48', x + 6, 60, z, s); const pl = new THREE.SpotLight(0xfff0d0, 22000, 300, .7, .6, 2); pl.position.set(x + 10, 58, z); pl.target.position.set(x + 10, 0, z); s.add(pl, pl.target); box(8, 1, 4, glow('#fff3d6', 3), x + 10, 59, z, s); }
    R.cam = [[-80, 80, 180], [60, 70, 170], [0, 4, 0]]; },
  museum(s, R) { s.background = new THREE.Color('#231d1a');
    box(300, 2, 220, mat('#ffffff', { map: rep(TEX.marble(), 6, 4), roughness: .25, metalness: .1 }), 0, -1, 0, s); box(300, 130, 4, mat('#ffffff', { map: rep(TEX.wall(30, 40), 5, 2) }), 0, 65, -90, s);
    [[-70, '#7a2f2f'], [0, '#2f4f7a'], [70, '#3e6a3a']].forEach(([x, c]) => { rbox(40, 30, 3, 1, '#c9a24a', x, 70, -87, s); box(34, 24, 1, mat(c, { roughness: .9 }), x, 70, -85.2, s); const sl = new THREE.SpotLight(0xfff0d0, 9000, 200, .4, .6, 2); sl.position.set(x, 120, -40); sl.target.position.set(x, 70, -88); s.add(sl, sl.target); });
    for (const x of [-60, 60]) { box(22, 34, 22, '#efe9df', x, 17, -20, s); sph(6, mat('#c9a24a', { metalness: .9, roughness: .25 }), x, 40, -20, s); }
    box(30, 30, 30, '#efe9df', 0, 15, 10, s); const gl2 = mat('#cfe8ff', { transparent: true, opacity: .25, roughness: .05, metalness: .2 }); box(30, 26, 30, gl2, 0, 43, 10, s); const lidG = box(30, 1, 30, gl2, 22, 31, 22, s); lidG.rotation.z = .2;
    for (let i = 0; i < 8; i++) { const sh = box(2 + Math.random() * 3, .4, 2 + Math.random() * 3, gl2, -10 + Math.random() * 30, .4, 30 + Math.random() * 20, s); sh.rotation.y = Math.random() * 3; }
    for (const x of [-30, 30]) cyl(1, 1.4, 22, '#c9a24a', x, 11, 50, s, 8); const rope = cyl(.8, .8, 60, '#8a1c1c', 0, 20, 50, s, 6); rope.rotation.z = Math.PI / 2;
    marker(1, 10, 34, s); marker(2, -20, 20, s); const top = new THREE.SpotLight(0xffe6c0, 20000, 300, .45, .5, 2); top.position.set(0, 140, 40); top.target.position.set(0, 30, 10); s.add(top, top.target);
    R.cam = [[-60, 70, 160], [60, 60, 150], [0, 30, -10]]; },
  office(s, R) { s.background = new THREE.Color('#2b3038');
    box(300, 2, 220, mat('#ffffff', { map: TEX.carpet(210), roughness: 1 }), 0, -1, 0, s); box(300, 120, 4, mat('#ffffff', { map: rep(TEX.wall(210, 70), 5, 2) }), 0, 60, -90, s);
    for (let i = 0; i < 6; i++) box(40, 2, 1, '#d8dde3', -80 + (i % 3) * 0, 50 + i * 6, -87, s); windowPane(s, -80, 64, -87.5, 44, 36, false);
    for (const [x, z] of [[-40, -20], [50, -20], [50, 40]]) { rbox(56, 3, 30, 1, '#b48a5a', x, 28, z, s); box(3, 27, 26, '#6d7782', x - 25, 13.5, z, s); box(3, 27, 26, '#6d7782', x + 25, 13.5, z, s); rbox(24, 16, 2, 1, '#1f232a', x, 40, z - 8, s); box(21, 13, .6, glow('#5aa0ff', .9), x, 40, z - 6.8, s); rbox(14, 3, 14, 2, '#2c2f36', x, 14, z + 22, s); }
    for (let i = 0; i < 3; i++) rbox(20, 60, 22, 1, '#8b939c', 110, 30, -70 + i * 0, s);
    const soot = box(60, 50, 1, mat('#1d1a18', { transparent: true, opacity: .55, roughness: 1 }), 80, 50, -87.4, s); soot.castShadow = false;
    cyl(3.4, 3.4, 18, '#c0182a', 128, 9, -30, s, 12); box(10, 1, 6, '#5a5a5a', -20, .5, 30, s);
    marker(1, 70, -40, s); marker(2, -10, 20, s); marker(3, 100, 0, s); for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight(0xe8f0ff, 900, 180, 2); pl.position.set(-60 + i * 50, 110, -10); s.add(pl); box(30, 1, 10, glow('#eef4ff', 2), -60 + i * 50, 118, -10, s); }
    R.cam = [[-70, 80, 160], [60, 70, 150], [0, 24, -10]]; }
};
let D3 = null;
function dioHost() {
  if (D3) return D3; if (!supported()) return null;
  const c = d.createElement('canvas'); c.className = 'fx3d-canvas'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Scene illustration');
  let r; try { r = makeRenderer(c); } catch (e) { return null; }
  const cam = new THREE.PerspectiveCamera(38, 2, 1, 2000);
  D3 = { c, r, cam, scenes: {}, cur: null, slot: null, run: false, t0: performance.now(), fpsN: 0, fpsA: 0, judged: false };
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); setMode('classic', true, 'Switched to Classic: the 3D view stopped on this device.'); });
  return D3;
}
function getScene(type) {
  const H = D3; if (H.scenes[type]) return H.scenes[type];
  const s = new THREE.Scene(), R = { s }; s.add(new THREE.HemisphereLight(0xcfe0ff, 0x30261c, 1.1)); keyLight(s, -120, 220, 160, 2, 220);
  (BUILD[type] || BUILD.house)(s, R); return (H.scenes[type] = R);
}
function mountDio(slot) {
  const H = dioHost(); if (!H) return; if (H.slot === slot && H.c.parentNode === slot) { if (!H.run) { H.run = true; requestAnimationFrame(dioLoop); } return; } const type = sceneType(slot.getAttribute('data-scene'), slot.getAttribute('data-hint'), slot.getAttribute('data-setting'));
  H.cur = getScene(type); H.slot = slot; slot.appendChild(H.c); slot.classList.add('has-3d'); H.t0 = performance.now();
  if (!H.run) { H.run = true; requestAnimationFrame(dioLoop); }
}
let lastT = 0;
function dioLoop(ts) {
  const H = D3; if (!H || !H.cur || !H.slot || !d.body.contains(H.slot) || mode() !== 'enh') { if (H) H.run = false; return; }
  const raw = (ts - lastT) / 1000; lastT = ts; const t = (ts - H.t0) / 1000;
  const cw = H.slot.clientWidth, ch = Math.round(cw * 0.42); if (H.c.width !== Math.round(cw * H.r.getPixelRatio())) { H.r.setSize(cw, ch, false); H.cam.aspect = cw / ch; H.cam.updateProjectionMatrix(); }
  const R = H.cur, a = R.cam[0], b = R.cam[1], k = (Math.sin(t * .18) + 1) / 2; H.cam.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); H.cam.lookAt(R.cam[2][0], R.cam[2][1], R.cam[2][2]);
  R.s.traverse(o => { if (o.userData.tick) o.userData.tick(t, Math.min(.05, raw || 0)); });
  const vis = H.slot.getBoundingClientRect(); if (vis.bottom > 0 && vis.top < innerHeight) H.r.render(R.s, H.cam);
  if (!H.judged && raw > 0 && raw < 1 && !d.hidden && t > .6) { H.fpsA += raw; H.fpsN++; if (H.fpsN >= 120) { H.judged = true; if (H.fpsA / H.fpsN > .036) { setMode('classic', true, 'Switched to Classic: this device ran Enhanced slowly.'); return; } } }
  requestAnimationFrame(dioLoop);
}
function scanSlots(root) {
  if (mode() !== 'enh') return;
  /* crime-scene-detective: svg.csd-art carries data-scene */
  root.querySelectorAll('svg.csd-art:not([data-fx])').forEach(svg => { svg.setAttribute('data-fx', '1'); const card = svg.closest('.csd-card') || svg.parentNode; card.querySelectorAll('.fx3d-slot').forEach(o => o.remove()); const sl = d.createElement('div');
    let sid = ''; try { const pk = w.FSGCSD && w.FSGCSD.story && w.FSGCSD.story.peek(); sid = (pk && pk.story) || ''; } catch (e) {} const sel = card.querySelector('select'); if (sel) sid = sel.value === 'random' ? '' : sel.value; sl.setAttribute('data-setting', sid); sl.className = 'fx3d-slot'; sl.setAttribute('data-scene', svg.getAttribute('data-scene') || ''); const q = s2 => { const e = card.querySelector(s2); return e ? e.textContent : ''; }; sl.setAttribute('data-hint', (q('.ga-meta') + ' ' + q('.cf-t') + ' ' + q('.cf-scene').slice(0, 220))); svg.parentNode.insertBefore(sl, svg); });
  /* case-file: add a scene above each case title */
  root.querySelectorAll('h2.cf-t:not([data-fx])').forEach(h => { h.setAttribute('data-fx', '1'); if (h.closest('.csd-card')) return; const sc = h.parentNode.querySelector('.cf-scene'); const sl = d.createElement('div'); sl.className = 'fx3d-slot'; sl.setAttribute('data-hint', h.textContent + ' ' + (sc ? sc.textContent : '')); const meta = h.parentNode.querySelector('.ga-meta'); h.parentNode.insertBefore(sl, meta && meta.nextSibling === h ? meta : h); });
  const slots = root.querySelectorAll('.fx3d-slot'); if (slots.length) mountDio(slots[slots.length - 1]);
}
function stories(root) {
  if (!root) return; let q = 0;
  const go = () => { q = 0; scanSlots(root); };
  new MutationObserver(() => { if (!q) { q = 1; requestAnimationFrame(go); } }).observe(root, { childList: true, subtree: true });
  onMode(m => { if (m === 'enh') { root.querySelectorAll('[data-fx]').forEach(e => e.removeAttribute('data-fx')); root.querySelectorAll('.fx3d-slot').forEach(e => e.remove()); go(); } else if (D3) { D3.run = false; root.querySelectorAll('.fx3d-slot').forEach(e => e.remove()); root.querySelectorAll('[data-fx]').forEach(e => e.removeAttribute('data-fx')); } });
  go();
}
function onMode(f) { listeners.push(f); }
/* the Classic / Enhanced switch for pages without the arcade cabinet */
function mountToggle(host, before) {
  const el = d.createElement('div'); el.className = 'fsg-gfx'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Graphics mode');
  el.innerHTML = '<span>Graphics</span><button type="button" data-g="classic">Classic</button><button type="button" data-g="enh">Enhanced</button><em></em>';
  const sync = (m, note) => { el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === m))); el.querySelector('em').textContent = note || ''; };
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g === 'enh' && !supported()) { sync('classic', 'This device cannot show 3D, so Classic stays on.'); return; } setMode(b.dataset.g); });
  onMode(sync); sync(mode()); if (before) host.parentNode.insertBefore(el, host); else host.appendChild(el); return el;
}
d.documentElement.classList.toggle('fsg-enh', mode() === 'enh');
if (!d.querySelector('link[href$="enhanced.css"]')) { const l = d.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./enhanced.css', import.meta.url).href; d.head.appendChild(l); }
w.FSG3D = { THREE, ready: true, supported, mode, setMode, onMode, skin, arcade, quizRoom, BX, TEX, mat, glow, box, rbox, cyl, sph, mesh, textTex, rep, keyLight, dust, makeRenderer, stories, mountToggle, sceneType, car, marker, person, tree, rboxGeo, Particles };
w.dispatchEvent(new Event('fsg3d-ready'));
export default w.FSG3D;
