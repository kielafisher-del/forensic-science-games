/* Retro Riff: 3D concert stage and note highway for Enhanced mode. Drawing only; timing and scoring stay in riff.js. */
import F from '../shared/fx3d.js';
const T = F.THREE, d = document;
const LCOL = ['#e4572e', '#F27A1A', '#2a9d8f', '#4d7cfe', '#b55dde'], LNAME = ['LEAD', 'RHYTHM', 'BASS', 'DRUMS', 'KEYS'], KEYL = 'DFJKL';
const SKIN = ['#f1c7a3', '#d9a77a', '#b07a4f', '#8a5a3a', '#5e3b26'], HAIRC = ['#1b1b1b', '#5a3a1e', '#a0522d', '#d8c27a', '#9a9a9a', '#e8e8e8'], SHIRT = ['#e4572e', '#2a9d8f', '#4d7cfe', '#b55dde', '#F27A1A', '#3c3c3c', '#ffffff'];
const ORDER = ['LG', 'RG', 'LV', 'BS', 'DR', 'KY', 'WC'];
const LANE_W = 30, LEN = 560;
function musician(m, slot) {
  const g = new T.Group(), lk = m && m.lk ? m.lk : [1, 0, 0, 2, 0];
  const skin = F.mat(SKIN[lk[0]] || SKIN[1], { roughness: .7 }), shirt = F.mat(SHIRT[lk[3]] || SHIRT[2], { roughness: .6 }), hair = F.mat(HAIRC[lk[2]] || HAIRC[0], { roughness: .8 });
  F.mesh(new T.CapsuleGeometry(5, 9, 4, 10), shirt, 0, 15, 0, g); F.sph(4.6, skin, 0, 28, 0, g); const hr = F.sph(4.9, hair, 0, 29.5, -.8, g); hr.scale.set(1, .75, 1);
  F.cyl(1.6, 1.6, 10, '#22263a', -2.2, 4, 0, g, 8); F.cyl(1.6, 1.6, 10, '#22263a', 2.2, 4, 0, g, 8);
  const armL = F.cyl(1.3, 1.3, 9, skin, -6, 16, 3, g, 6), armR = F.cyl(1.3, 1.3, 9, skin, 6, 16, 3, g, 6); armL.rotation.x = armR.rotation.x = -1;
  if (slot === 'LG' || slot === 'RG' || slot === 'BS') { const inst = new T.Group(); F.rbox(9, 12, 2.4, 1.2, F.mat(slot === 'BS' ? '#2a2a2a' : slot === 'LG' ? '#c0392b' : '#e0b04a', { roughness: .3, metalness: .2 }), 0, 0, 0, inst); F.box(1.6, 16, 1.4, '#6b4226', 0, 13, 0, inst); inst.position.set(0, 14, 5); inst.rotation.z = -.9; g.add(inst); }
  if (slot === 'DR') { const kit = new T.Group(); const kick = F.cyl(7, 7, 6, F.mat('#c33', { roughness: .4 }), 0, 7, 0, kit, 18); kick.rotation.x = Math.PI / 2; F.cyl(4, 4, 3, '#ddd', -9, 13, 2, kit, 14); F.cyl(4, 4, 3, '#ddd', 9, 13, 2, kit, 14); const cy = F.cyl(6, 6, .4, F.mat('#e6c25a', { metalness: .9, roughness: .2 }), 12, 22, 0, kit, 18); kit.position.set(0, 0, 10); g.add(kit); g.userData.cym = cy; }
  if (slot === 'KY') { const k = new T.Group(); F.box(24, 2, 8, '#222', 0, 0, 0, k); F.box(22, .6, 5, '#f4f4f4', 0, 1.2, 1, k); F.box(1.5, 12, 1.5, '#555', -9, -6, 0, k); F.box(1.5, 12, 1.5, '#555', 9, -6, 0, k); k.position.set(0, 13, 9); g.add(k); }
  if (slot === 'LV' || slot === 'WC') { F.cyl(.6, .6, 26, '#888', 0, 13, 8, g, 6); F.sph(1.6, '#333', 0, 27, 8, g); }
  g.userData.arms = [armL, armR]; return g;
}
let host = null, tried = false;
function make(cv) {
  if (!F.supported()) return null;
  const gl = d.createElement('canvas'); gl.className = 'rr-gl'; gl.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(gl, cv);
  let r; try { r = F.makeRenderer(gl); } catch (e) { gl.remove(); return null; }
  const scene = new T.Scene(); scene.background = new T.Color('#070914'); scene.fog = new T.Fog('#070914', 380, 900);
  scene.add(new T.HemisphereLight(0x9fb4ff, 0x140c18, .7));
  const cam = new T.PerspectiveCamera(52, 320 / 400, 1, 3000);
  /* highway */
  const hw = new T.Group(); scene.add(hw);
  const road = F.box(LANE_W * 5 + 6, 3, LEN + 60, F.mat('#151a2c', { roughness: .45, metalness: .3 }), 0, -1.5, -LEN / 2 + 30, hw);
  for (let l = 0; l <= 5; l++) { const s = F.box(.8, .4, LEN + 60, F.glow('#2c3a66', .8), (l - 2.5) * LANE_W, .3, -LEN / 2 + 30, hw); s.castShadow = false; }
  const rails = [-1, 1].map(sg => { const m = F.glow('#2EE6FF', 1.6).clone(); const b = F.box(2.4, 3, LEN + 60, m, sg * (LANE_W * 2.5 + 3), 1.5, -LEN / 2 + 30, hw); b.castShadow = false; return b; });
  const beatLines = []; for (let i = 0; i < 16; i++) { const b = F.box(LANE_W * 5, .3, 1, F.glow('#3a4a80', .9), 0, .4, 0, hw); b.castShadow = false; beatLines.push(b); }
  const hitBar = F.box(LANE_W * 5 + 6, 1.2, 2.4, F.glow('#cfd6e4', 1.2).clone(), 0, 1, 0, hw);
  const frets = LCOL.map((c, l) => { const g = new T.Group(); const ring = F.mesh(new T.TorusGeometry(10, 2.4, 10, 28), F.mat(c, { emissive: new T.Color(c), emissiveIntensity: .25, metalness: .4, roughness: .3 }).clone(), 0, 0, 0, g); ring.rotation.x = -Math.PI / 2; const cap = F.cyl(8, 8, 2, F.mat('#0b0f1a', { roughness: .4 }).clone(), 0, 0, 0, g, 24); const lab = new T.Mesh(new T.PlaneGeometry(26, 9), new T.MeshBasicMaterial({ map: F.textTex(LNAME[l] + ' ' + KEYL[l], { w: 256, h: 88, size: 44, color: c }), transparent: true, toneMapped: false })); lab.rotation.x = -Math.PI / 2.4; lab.position.set(0, 0, 20); g.add(lab); g.position.set((l - 2) * LANE_W, 2, 0); hw.add(g); return { g, ring, cap }; });
  const pool = []; const gemGeo = new T.CylinderGeometry(9, 9, 4.5, 24); const capGeo = new T.CylinderGeometry(5.5, 5.5, 5, 20);
  function gem(i) { if (pool[i]) return pool[i]; const g = new T.Group(); const body = new T.Mesh(gemGeo, new T.MeshStandardMaterial({ color: '#fff', emissive: new T.Color('#000'), roughness: .25, metalness: .3 })); body.castShadow = true; const top = new T.Mesh(capGeo, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .2, metalness: .6 })); top.position.y = .6; g.add(body, top); hw.add(g); pool[i] = { g, body, top }; return pool[i]; }
  /* stage, band, lights */
  const stage = new T.Group(); scene.add(stage); stage.position.set(0, 0, -LEN - 40);
  F.box(420, 18, 120, F.mat('#ffffff', { map: F.rep(F.TEX.wood(), 4, 2), roughness: .5 }), 0, -9, 0, stage);
  F.box(500, 260, 6, F.mat('#120c22', { roughness: .9 }), 0, 110, -70, stage);
  const truss = F.box(440, 6, 6, F.mat('#888', { metalness: .8, roughness: .3 }), 0, 170, -10, stage);
  const spots = []; const cols = [0xff3ea5, 0x2ee6ff, 0xffd23f, 0x5bff6a, 0xb55dde];
  for (let i = 0; i < 5; i++) { const sp = new T.SpotLight(cols[i], 90000, 900, .28, .5, 2); sp.position.set(-180 + i * 90, 165, -10); sp.target.position.set(-180 + i * 90, 0, 40); stage.add(sp, sp.target); const cone = F.mesh(new T.ConeGeometry(40, 170, 24, 1, true), new T.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: .07, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), -180 + i * 90, 82, 10, stage, false); spots.push({ sp, cone, i }); }
  const amp = [-170, 170].map(x => { const a = F.rbox(40, 50, 26, 3, '#1b1b1f', x, 25, -30, stage); F.box(32, 40, 1, F.mat('#2a2a30', { roughness: 1 }), x, 25, -16.5, stage); return a; });
  const band = new T.Group(); stage.add(band); let bandKey = ''; const bandFill = new T.PointLight(0xffe8d0, 40000, 240, 2); bandFill.position.set(0, 110, 70); stage.add(bandFill);
  const crowd = new T.Group(); scene.add(crowd); const cm = F.mat('#05060c', { roughness: 1 });
  for (let i = 0; i < 70; i++) { const s = F.sph(5 + Math.random() * 2, cm, (Math.random() - .5) * 460, 2, 0, crowd); s.position.z = -LEN + 70 + Math.random() * 60; s.position.x = (s.position.x > -90 && s.position.x < 90) ? s.position.x + Math.sign(s.position.x || 1) * 90 : s.position.x; s.userData.p = Math.random() * 6; }
  const motes = F.dust(scene, 260, 600, 300, 900, 0xb0c8ff); motes.position.z = -400;
  const parts = new F.Particles(scene, 400);
  const key = F.keyLight(scene, -100, 300, 200, 1.2, 400); key.castShadow = false; r.shadowMap.enabled = false;
  const h = { gl, r, scene, cam, lost: false, lw: 0, lh: 0, ft: 0, fn: 0, lastFx: 0 };
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); h.lost = true; F.setMode('classic', true, 'Switched to Classic: the 3D view stopped on this device.'); });
  h.frame = function (G, t, o) {
    const cw = cv.offsetWidth, ch = cv.offsetHeight; if (cw !== h.lw || ch !== h.lh) { h.lw = cw; h.lh = ch; r.setSize(cw, ch, false); cam.aspect = cw / ch; cam.updateProjectionMatrix(); }
    gl.style.left = cv.offsetLeft + 'px'; gl.style.top = cv.offsetTop + 'px'; gl.style.width = cw + 'px'; gl.style.height = ch + 'px';
    const play = G.phase === 'play', now = performance.now() / 1000, star = G.starOn > 0;
    if (play || G.phase === 'results') { cam.position.set(0, 150, 230); cam.lookAt(0, 6, -250); }
    else { const a = Math.sin(now * .2) * .35; cam.position.set(Math.sin(a) * 260, 90, -LEN + 300 + Math.cos(a) * 60); cam.lookAt(0, 50, -LEN - 40); }
    /* band */
    const k = ORDER.filter(s => G.band && G.band[s]).join(','); if (k !== bandKey) { bandKey = k; band.clear(); const sl = k ? k.split(',') : []; sl.forEach((s, i) => { const R = window.RIFF_ROSTER, m = R && R.p ? R.p[G.band[s]] : null; const mm = musician(m, s); mm.position.set((i - (sl.length - 1) / 2) * 52, 0, (i % 2) * -20); mm.scale.setScalar(1.9); mm.userData.s = s; band.add(mm); }); }
    const beatT = G.chart ? (t - 2) / G.chart.b : now * 2, ph = beatT - Math.floor(beatT);
    band.children.forEach((m, i) => { const bob = play ? Math.max(0, 1 - ph * 3) : .3 * (Math.sin(now * 3 + i) + 1) / 2; m.position.y = bob * 3; m.rotation.y = Math.sin(now * .8 + i) * .25; const a = m.userData.arms; if (a) { a[0].rotation.x = -1 - bob * .5; a[1].rotation.x = -1 + Math.sin(now * 12 + i) * (play ? .35 : .1); } });
    spots.forEach(s => { const sw = Math.sin(now * (.6 + s.i * .13) + s.i) * 80; s.sp.target.position.x = -180 + s.i * 90 + sw; s.cone.rotation.z = -sw / 300; s.sp.intensity = (star ? 150000 : 80000) * (play ? .7 + .3 * Math.max(0, 1 - ph * 2) : 1); });
    crowd.children.forEach(c => { c.position.y = 4 + Math.abs(Math.sin(now * 4 + c.userData.p)) * (play ? 6 : 2); });
    /* highway. TW is song-time on screen (tempo and scroll), passed from riff.js. */
    hw.visible = true; const travel = (o && o.TW) || (G.chart && G.chart.travel) || (o && o.TRAVEL) || 1.6;
    const zAt = tt => -((tt - t) / travel) * LEN;
    rails.forEach(b => { b.material.color.set(star ? '#d58bff' : '#2EE6FF'); b.material.emissive.set(star ? '#d58bff' : '#2EE6FF'); b.material.emissiveIntensity = 1.2 + (play ? .8 * Math.max(0, 1 - ph * 2) : 0); });
    hitBar.material.emissive.set(star ? '#b55dde' : '#cfd6e4');
    const bb = (G.chart && G.chart.b) || .5; let bi = 0;
    for (let bl = Math.ceil((t - travel) / bb); bl * bb < t + travel && bi < beatLines.length; bl++) { const z = zAt(bl * bb + 2); if (z > 30 || z < -LEN) continue; beatLines[bi].position.z = z; beatLines[bi].visible = play; bi++; }
    for (; bi < beatLines.length; bi++) beatLines[bi].visible = false;
    frets.forEach((f, l) => { const held = play && G.laneHeld && G.laneHeld(l); const on = held || (play && G.keysDown && G.keysDown[l] && performance.now() - G.keysDown[l] < 110); f.ring.material.emissiveIntensity = on ? 2.4 : .3; f.cap.material.color.set(on ? LCOL[l] : '#0b0f1a'); f.g.position.y = on ? -1 : 2; });
    const tails = h.tails || (h.tails = []), links = h.links || (h.links = []);
    function bar(pool, i, col) { if (pool[i]) return pool[i]; const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: col, emissive: new T.Color(col), roughness: .35, metalness: .25 })); m.castShadow = true; hw.add(m); pool[i] = m; return m; }
    let gi = 0, ti = 0, li = 0;
    if (play && G.notes) {
      for (let i = 0; i < G.notes.length; i++) {
        const n = G.notes[i]; if (n.t > t + travel) break;
        if (n.pair > n.l && n.h <= 0 && !n.hold) { const z = zAt(n.t); if (z < 40 && z > -LEN) { const lk = bar(links, li++, '#ffffff'); lk.visible = true; lk.scale.set((n.pair - n.l) * LANE_W, 1.2, 2.2); lk.position.set(((n.l + n.pair) / 2 - 2) * LANE_W, 3.2, z); } }
        const hold = n.len > 0;
        if (hold && n.hold !== 2) {
          const dead = n.hold === -1 || n.h < 0, act = n.hold === 1;
          const zH = act ? 0 : zAt(n.t), zE = zAt(n.te);
          const z0 = Math.max(-LEN - 10, Math.min(zH, zE)), z1 = Math.min(40, Math.max(zH, zE));
          if (z1 - z0 > 1.5) { const tm = bar(tails, ti++, LCOL[n.l]); const col = dead ? '#555555' : LCOL[n.l]; tm.visible = true; tm.scale.set(act ? 14 : 11, act ? 5 : 3.2, z1 - z0); tm.position.set((n.l - 2) * LANE_W, act ? 4 : 2.4, (z0 + z1) / 2); tm.material.color.set(col); tm.material.emissive.set(dead ? '#222222' : col); tm.material.emissiveIntensity = act ? 1 : .35; }
          if (act || n.hold === -1) continue;
        } else if (n.h > 0) continue;
        const z = zAt(n.t); if (z > 40 || z < -LEN - 10) continue;
        const gm = gem(gi++); gm.g.visible = true; gm.g.position.set((n.l - 2) * LANE_W, 3, z); const c = n.h < 0 ? '#555' : n.star ? '#ffffff' : LCOL[n.l]; gm.body.material.color.set(c); gm.body.material.emissive.set(n.h < 0 ? '#000' : c); gm.body.material.emissiveIntensity = n.star ? 1.4 : .45; gm.top.material.color.set(n.star ? LCOL[n.l] : '#ffffff'); gm.g.rotation.y = n.star ? now * 4 : 0;
      }
    }
    for (let i = gi; i < pool.length; i++) pool[i].g.visible = false;
    for (let i = ti; i < tails.length; i++) tails[i].visible = false;
    for (let i = li; i < links.length; i++) links[i].visible = false;
    if (G.fx) G.fx.forEach(f => { if (f.k !== 'x' && f.t > h.lastFx) { h.lastFx = f.t; const col = f.k === 'p' ? '#ffffff' : f.k === 'r' ? '#7dffb2' : f.k === 'h' ? '#8fe9ff' : LCOL[f.l] || '#ffffff'; parts.emit(new T.Vector3((f.l - 2) * LANE_W, 6, 0), col, f.k === 'p' ? 26 : 14, 120, 60); } });
    if (!play) h.lastFx = 0;
    parts.update(1 / 60); scene.traverse(q => { if (q.userData.tick) q.userData.tick(now, 1 / 60); });
    r.render(scene, cam);
    /* slow-device fallback */
    const raw = h.lt ? now - h.lt : 0; h.lt = now; if (raw > 0 && raw < 1 && !d.hidden) { h.ft += raw; h.fn++; if (h.fn >= 150) { if (h.ft / h.fn > .036) F.setMode('classic', true, 'Switched to Classic: this device ran Enhanced slowly.'); h.ft = 0; h.fn = 0; } }
  };
  h.show = on => { gl.style.display = on ? 'block' : 'none'; };
  return h;
}
const cv = d.getElementById('rr-canvas');
window.__riff3d = {
  on() { if (F.mode() !== 'enh' || !cv) { if (host) host.show(false); return false; } if (!host && !tried) { tried = true; host = make(cv); } if (!host || host.lost) return false; host.show(true); return true; },
  frame(G, t, o) { if (host) host.frame(G, t, o); }
};
const st = d.createElement('style'); st.textContent = '.rr-stage #rr-canvas{position:relative;z-index:1}.rr-stage canvas.rr-gl{position:absolute;z-index:0;display:block;pointer-events:none;image-rendering:auto}.rr-stage .rr-ov{z-index:2}.fsg-gfx{margin:0}.fsg-gfx span{color:#9aa}'; d.head.appendChild(st);
const tools = d.querySelector('.rr-tools'); if (tools) F.mountToggle(tools);
