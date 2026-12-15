/* TFR N64 3D games: shared shell (renderer with optional low-res retro scale, input for keyboard and touch, HUD, title/end screens). */
import * as THREE from "./three.module.js";
export { THREE };

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
/* slight ordered dither baked into procedural textures for the authentic look */
export function dither(ctx, w, h, amt) {
  const b = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (b[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * (amt || 18), i = (y * w + x) * 4;
    d[i] = Math.max(0, Math.min(255, d[i] + o)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + o)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + o));
  }
  ctx.putImageData(img, 0, 0);
}
export function noise(ctx, w, h, n, color, size) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) ctx.fillRect(Math.floor(Math.random() * w), Math.floor(Math.random() * h), size || 1, size || 1);
}

export class Shell {
  constructor(opts) {
    this.opts = opts;
    this.stage = document.getElementById("stage");
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(1);
    this.stage.insertBefore(this.renderer.domElement, this.stage.firstChild);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.1, 600);
    this.retro = false;
    try { this.retro = localStorage.getItem("tfr-n64-retro") === "1"; } catch (e) {}
    const rc = document.getElementById("opt-retro");
    if (rc) { rc.checked = this.retro; rc.addEventListener("change", () => { this.retro = rc.checked; try { localStorage.setItem("tfr-n64-retro", rc.checked ? "1" : "0"); } catch (e) {} this.resize(); }); }
    this.keys = {}; this.pressed = {}; this.touch = {};
    this.bindInput();
    this.frames = 0; this.fpsT = performance.now(); this.fps = 0; this.minFps = 999;
    this.last = performance.now();
    this.paused = false;
    window.addEventListener("resize", () => this.resize());
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(this.stage);
    this.resize();
    this.hud = document.getElementById("hud");
    this.bannerEl = document.getElementById("banner");
    this._sh = 0; this._shOff = new THREE.Vector3();
    this.flashEl = document.createElement("div"); this.flashEl.className = "hitflash"; this.stage.appendChild(this.flashEl);
    window.TFRShell = this;
  }
  reduced() { return !!(window.TFRArcade && window.TFRArcade.settings.reduced); }
  /* camera shake (amount in world units, decays quickly); skipped with reduced motion */
  shake(a) { if (this.reduced()) return; this._sh = Math.min(1.2, Math.max(this._sh, a || 0.3)); }
  /* full-stage color flash on hits; skipped with reduced motion */
  flash(color, op) {
    if (this.reduced() || !this.flashEl) return;
    const f = this.flashEl; f.style.background = color || "#ffffff"; f.style.transition = "none"; f.style.opacity = String(op || 0.35);
    requestAnimationFrame(() => { f.style.transition = "opacity 0.28s ease-out"; f.style.opacity = "0"; });
  }
  sfx(name) { if (window.TFRArcade) window.TFRArcade.sfx(name); }
  resize() {
    const w = this.stage.clientWidth || 640, h = this.stage.clientHeight || 480;
    const scale = this.retro ? 0.5 : Math.min(1, 900 / Math.max(w, 1));
    this.renderer.setSize(Math.max(160, Math.round(w * scale)), Math.max(120, Math.round(h * scale)), false);
    this.renderer.domElement.classList.toggle("pix", this.retro);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 72 : 60;
    this.camera.updateProjectionMatrix();
  }
  bindInput() {
    const typing = (e) => e.target && /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName);
    window.addEventListener("keydown", (e) => {
      if (typing(e)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Enter"].includes(k)) e.preventDefault();
      if (!this.keys[k]) this.pressed[k] = true;
      this.keys[k] = true;
      if (this.onKey) this.onKey(k);
    });
    window.addEventListener("keyup", (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = false; });
    window.addEventListener("blur", () => { this.keys = {}; });
    document.querySelectorAll("[data-key]").forEach((b) => {
      const k = b.dataset.key;
      const down = (e) => { e.preventDefault(); if (!this.keys[k]) this.pressed[k] = true; this.keys[k] = true; b.classList.add("down"); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
      const up = (e) => { e.preventDefault(); this.keys[k] = false; b.classList.remove("down"); };
      b.addEventListener("pointerdown", down); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
      b.addEventListener("contextmenu", (e) => e.preventDefault());
    });
  }
  down(...ks) { return ks.some((k) => this.keys[k]); }
  hit(...ks) { const h = ks.some((k) => this.pressed[k]); ks.forEach((k) => { this.pressed[k] = false; }); return h; }
  clearPressed() { this.pressed = {}; }
  setHud(html) { if (this.hud) this.hud.innerHTML = html; }
  banner(text, ms, color) {
    if (!this.bannerEl) return;
    if (window.TFRArcade && window.TFRArcade.onBanner) window.TFRArcade.onBanner(color);
    this.bannerEl.textContent = text; this.bannerEl.hidden = false; this.bannerEl.style.borderColor = color || "#7EC8E3";
    clearTimeout(this._bt); this._bt = setTimeout(() => { this.bannerEl.hidden = true; }, ms || 1200);
  }
  start(update) {
    const loop = (now) => {
      requestAnimationFrame(loop);
      let dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      this.frames++;
      if (now - this.fpsT >= 1000) { this.fps = Math.round(this.frames * 1000 / (now - this.fpsT)); if (this.fps < this.minFps && this.framesRun) this.minFps = this.fps; this.framesRun = true; this.frames = 0; this.fpsT = now; const f = document.getElementById("fps"); if (f && location.search.includes("fps")) { f.hidden = false; f.textContent = this.fps + " fps"; } }
      if (!document.querySelector(".qov") && !this.paused) update(dt, now / 1000);
      let shook = false;
      if (this._sh > 0.002 && !this.paused) {
        const a = this._sh; this._shOff.set((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a * 0.5);
        this.camera.position.add(this._shOff); shook = true; this._sh *= Math.pow(0.002, dt);
      }
      this.renderer.render(this.scene, this.camera);
      if (shook) this.camera.position.sub(this._shOff);
      if (!this._loaded) { this._loaded = true; if (window.TFRArcade) window.TFRArcade.loaded(); }
      this.pressed = {};
    };
    requestAnimationFrame(loop);
  }
}

export function best(key) { try { return +(localStorage.getItem("tfr-n64-best-" + key) || 0); } catch (e) { return 0; } }
export function saveBest(key, v, lower) {
  if (window.TFRArcade && !lower) v = window.TFRArcade.finalScore(key, v);
  const b = best(key);
  const better = lower ? (b === 0 || v < b) : v > b;
  if (better) { try { localStorage.setItem("tfr-n64-best-" + key, String(v)); } catch (e) {} }
  return better ? v : b;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);


/* ---------- v2 graphics helpers (N64/PS1 style): sky dome, particles, smooth camera, forensic props ---------- */
export function skyDome(scene, o) {
  o = o || {};
  const tex = canvasTexture(64, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, o.top || "#0d2a4f"); g.addColorStop(0.48, o.mid || "#5aa3c8"); g.addColorStop(0.52, o.horizon || "#bfe3f2"); g.addColorStop(1, o.bottom || "#2a3a4a");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (o.stars) { c.fillStyle = "#ffffff"; for (let i = 0; i < 70; i++) c.fillRect((Math.random() * w) | 0, (Math.random() * h * 0.42) | 0, 1, 1); }
    if (o.clouds !== false) {
      for (let i = 0; i < (o.clouds || 9); i++) {
        const cx = Math.random() * w, cy = h * (0.22 + Math.random() * 0.22), r = 3 + Math.random() * 5;
        c.fillStyle = o.cloud || "rgba(255,255,255,0.75)";
        for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(cx + k * r * 0.9 - r, cy + (k % 2) * 1.5, r * 1.3, r * 0.6, 0, 0, 7); c.fill(); }
      }
    }
    dither(c, w, h, 14);
  });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(o.repeat || 5, 1); tex.magFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.SphereGeometry(o.radius || 400, 24, 12), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; scene.add(m);
  scene.background = new THREE.Color(o.bottom || "#2a3a4a");
  return m;
}

export class Particles {
  constructor(scene, n, size) {
    this.n = n || 300; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.n * 3); this.col = new Float32Array(this.n * 3);
    this.vel = new Float32Array(this.n * 3); this.life = new Float32Array(this.n); this.grav = new Float32Array(this.n);
    for (let k = 0; k < this.n; k++) this.pos[k * 3 + 1] = -9999;
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.PointsMaterial({ size: size || 0.25, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; scene.add(this.pts);
    this._c = new THREE.Color();
  }
  burst(p, count, color, speed, grav, life, spread) {
    this._c.set(color);
    for (let k = 0; k < count; k++) {
      const j = this.i; this.i = (this.i + 1) % this.n;
      this.pos[j * 3] = p.x; this.pos[j * 3 + 1] = p.y; this.pos[j * 3 + 2] = p.z;
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, s = (speed || 4) * (0.4 + Math.random() * 0.6), r = Math.sqrt(1 - u * u);
      this.vel[j * 3] = Math.cos(a) * r * s + (spread ? spread.x : 0); this.vel[j * 3 + 1] = Math.abs(u) * s + (spread ? spread.y : 0); this.vel[j * 3 + 2] = Math.sin(a) * r * s + (spread ? spread.z : 0);
      this.col[j * 3] = this._c.r; this.col[j * 3 + 1] = this._c.g; this.col[j * 3 + 2] = this._c.b;
      this.life[j] = (life || 0.8) * (0.6 + Math.random() * 0.4); this.grav[j] = grav == null ? 9 : grav;
    }
  }
  update(dt) {
    for (let j = 0; j < this.n; j++) {
      if (this.life[j] <= 0) continue;
      this.life[j] -= dt;
      if (this.life[j] <= 0) { this.pos[j * 3 + 1] = -9999; continue; }
      this.vel[j * 3 + 1] -= this.grav[j] * dt;
      this.pos[j * 3] += this.vel[j * 3] * dt; this.pos[j * 3 + 1] += this.vel[j * 3 + 1] * dt; this.pos[j * 3 + 2] += this.vel[j * 3 + 2] * dt;
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
  }
}

const _v = new THREE.Vector3();
export function smoothCam(cam, pos, look, dt, k, state) {
  const a = 1 - Math.pow(k || 0.004, dt);
  cam.position.lerp(pos, a);
  state = state || cam.userData; if (!state.look) state.look = look.clone();
  state.look.lerp(look, a); cam.lookAt(state.look);
}

export function blobShadow(r, op) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r || 0.5, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: op || 0.32, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}

/* labeled texture: text on a colored panel (pixel font look) */
export function labelTexture(text, bg, fg, w, h, font) {
  return canvasTexture(w || 128, h || 32, (c, W, H) => {
    c.fillStyle = bg || "#F27A1A"; c.fillRect(0, 0, W, H);
    c.fillStyle = fg || "#0b1220"; c.font = font || "bold " + Math.round(H * 0.55) + "px monospace"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(text, W / 2, H / 2 + 1);
  });
}
/* barrier tape (orange with dark text; no yellow) between two points */
export function sceneTape(a, b, y) {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const t = labelTexture("EVIDENCE AREA  DO NOT CROSS  ", "#F27A1A", "#0b1220", 256, 24);
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, len / 6), 1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.32), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  m.position.set((a.x + b.x) / 2, y || 1, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  return m;
}
/* numbered evidence tent marker */
export function evidenceMarker(n, color) {
  const g = new THREE.Group();
  const t = labelTexture(String(n), color || "#F27A1A", "#0b1220", 32, 32);
  const mat = new THREE.MeshLambertMaterial({ map: t, flatShading: true });
  const side = new THREE.PlaneGeometry(0.5, 0.45);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(side, mat); p.position.set(0, 0.2, s * 0.11); p.rotation.x = s * 0.45; p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); }
  return g;
}
