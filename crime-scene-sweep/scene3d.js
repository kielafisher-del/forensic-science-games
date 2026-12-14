/* Crime Scene Sweep: 3D room search and evidence models for Enhanced mode. Drawing only. */
import F from '../shared/fx3d.js';
const T = F.THREE;
function model(k, s) {
  const g = new T.Group(), m = F.mat, add = (geo, mm, x, y, z) => F.mesh(geo, typeof mm === 'string' ? m(mm) : mm, x * s, y * s, z * s, g);
  switch (k) {
    case 'shirt': { const c = m('#d8d0c8', { roughness: .95 }); add(F.rboxGeo(12 * s, 10 * s, 2 * s, .8 * s), c, 0, 0, 0); const sl = F.rboxGeo(4 * s, 4 * s, 1.8 * s, .6 * s); add(sl, c, -7, 2.5, 0).rotation.z = .5; add(sl, c, 7, 2.5, 0).rotation.z = -.5; add(new T.CircleGeometry(2.2 * s, 12), m('#7a2e30', { roughness: 1 }), -1, -1, 1.05); break; }
    case 'drop': { const d = add(new T.SphereGeometry(2.6 * s, 16, 10), m('#6a1a22', { roughness: .3 }), 0, 0, 0); d.scale.set(1, 1.3, .3); break; }
    case 'casing': { const c = add(new T.CylinderGeometry(1.3 * s, 1.3 * s, 8 * s, 14), m('#d6a03a', { metalness: .95, roughness: .25 }), 0, 0, 1.3); add(new T.CylinderGeometry(1.5 * s, 1.5 * s, .8 * s, 14), m('#a0702a', { metalness: .9, roughness: .3 }), 0, -4, 1.3); break; }
    case 'glass': { add(new T.CylinderGeometry(3.4 * s, 2.8 * s, 10 * s, 20, 1, true), m('#cfefff', { transparent: true, opacity: .45, roughness: .05, metalness: .1, side: T.DoubleSide }), 0, 0, 3.4).rotation.x = 0; add(new T.CircleGeometry(1.4 * s, 12), m('#ffffff', { transparent: true, opacity: .7 }), 1, 1, 6.9); break; }
    case 'shoe': { add(new T.BoxGeometry(9 * s, 16 * s, 1 * s), m('#6b4a2b', { roughness: 1 }), 0, 0, 0); const sole = m('#2a1a0a', { roughness: 1 }); for (let i = 0; i < 5; i++) add(new T.BoxGeometry(5 * s, 1.2 * s, .6 * s), sole, 0, -5 + i * 2.2, .6); add(new T.CircleGeometry(2.4 * s, 12), sole, 0, 5, .55); break; }
    case 'hair': { const pts = []; for (let i = 0; i <= 20; i++) pts.push(new T.Vector3((i - 10) * .6 * s, Math.sin(i * .7) * 1.6 * s, .5 * s)); add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .25 * s, 5), m('#5a3a1a'), 0, 0, 0); break; }
    case 'butt': { add(new T.CylinderGeometry(1 * s, 1 * s, 7 * s, 12), m('#f2ede2'), -1, 0, 1).rotation.z = Math.PI / 2; add(new T.CylinderGeometry(1.05 * s, 1.05 * s, 3 * s, 12), m('#d88a3a'), 4, 0, 1).rotation.z = Math.PI / 2; break; }
    case 'debris': { const c = m('#2c221e', { roughness: 1, flatShading: true }); for (let i = 0; i < 5; i++) { const q = add(new T.DodecahedronGeometry((1.4 + (i % 3) * .5) * s, 0), c, (i - 2) * 2.2, Math.sin(i * 2) * 2, 1); q.rotation.set(i, i * 2, 0); } break; }
    case 'fiber': { [['#3A6BD8', -1], ['#E04040', 1.4], ['#3A6BD8', 2.6]].forEach(([c, y], i) => { const pts = []; for (let j = 0; j <= 10; j++) pts.push(new T.Vector3((j - 5) * .9 * s, (y + Math.sin(j + i) * .5) * s, .4 * s)); add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, .22 * s, 5), m(c), 0, 0, 0); }); break; }
  }
  return g;
}
F.skin('crime-scene-sweep', h => {
  const { scene, P } = h;
  const Q = F.quizRoom(h, { bg: 0x120f1c, wallTex: F.TEX.wall(265, 30), deskTex: F.TEX.wood(), lamp: 0xffd9a0 });
  const room = new T.Group(); scene.add(room);
  const floor = F.box(226, 166, 6, F.mat('#ffffff', { map: F.rep(F.TEX.wood(), 2, 2), roughness: .6 }), 0, 0, 0, room); floor.position.copy(P(120, 122, -33));
  for (const [x, y, w2, h2] of [[120, 38, 230, 4], [120, 206, 230, 4], [6, 122, 4, 170], [234, 122, 4, 170]]) { const b = F.box(w2, h2, 22, '#4a3a55', 0, 0, 0, room); b.position.copy(P(x, y, -20)); }
  const rug = F.box(90, 50, 1.4, F.mat('#ffffff', { map: F.TEX.carpet(275) }), 0, 0, 0, room); rug.position.copy(P(75, 165, -29.5));
  const couch = new T.Group(); F.rbox(60, 24, 12, 3, '#3a5a8a', 0, -2, 0, couch); F.rbox(60, 7, 18, 3, '#2e4a75', 0, 10, 3, couch); F.rbox(8, 24, 16, 3, '#2e4a75', -30, -2, 2, couch); F.rbox(8, 24, 16, 3, '#2e4a75', 30, -2, 2, couch); couch.position.copy(P(50, 64, -24)); room.add(couch);
  const table = new T.Group(); F.rbox(70, 30, 3, 1, F.mat('#ffffff', { map: F.TEX.wood() }), 0, 0, 12, table); for (const [x, y] of [[-30, -12], [30, -12], [-30, 12], [30, 12]]) F.box(3, 3, 12, '#4a3a2a', x, y, 5, table); table.position.copy(P(185, 71, -30)); room.add(table);
  const plant = F.cyl(5, 4, 8, '#8a4a2a', 0, 0, 0, room, 12); plant.rotation.x = Math.PI / 2; plant.position.copy(P(215, 185, -26)); const leaf = F.mesh(new T.IcosahedronGeometry(8, 0), F.mat('#3e8a44', { flatShading: true }), 0, 0, 0, room); leaf.position.copy(P(215, 185, -16));
  const ring = F.mesh(new T.TorusGeometry(13, 1.2, 8, 32), F.glow('#2EE6FF', 1.4), 0, 0, 0, room, false); 
  const tLight = new T.PointLight(0xfff0d8, 9000, 600, 2); tLight.position.set(0, 60, 200); room.add(tLight);
  const items = new Map(); let itemsRef = null;
  const tents = []; function tent(n) { const g = new T.Group(); F.rbox(12, 10, 4, 1, F.mat('#ffd21a', { roughness: .4 }), 0, 0, 0, g); const p = new T.Mesh(new T.PlaneGeometry(8, 8), new T.MeshBasicMaterial({ map: F.textTex(String(n), { w: 64, h: 64, size: 52, bg: '#ffd21a' }), toneMapped: false })); p.position.z = 2.1; g.add(p); g.rotation.x = -.35; room.add(g); return g; }
  const hero = new T.Group(); scene.add(hero); let heroK = '';
  const timerS = F.box(240, 4, 4, F.glow('#2EE6FF', 1.6).clone(), 0, 0, 0, scene); timerS.position.copy(P(120, 316, -2));
  const demo = ['shirt', 'casing', 'glass', 'shoe', 'butt', 'fiber'].map((k, i) => { const m = model(k, 1.6); m.position.copy(P(40 + (i % 3) * 80, 100 + Math.floor(i / 3) * 70, -18)); room.add(m); return m; });
  return {
    update(g, S, mode, t, dt, play) {
      const search = play && S && S.ph === 'search';
      const quiz = play && S && S.q && (S.ph === 'ask' || S.ph === 'rev');
      room.visible = search || !play; Q.exhibit.visible = !!quiz; Q.setKeys(S, play && quiz, t);
      demo.forEach((m, i) => { m.visible = !play; m.rotation.z = t * .6 + i; });
      if (search) {
        if (itemsRef !== S.items) { items.forEach(o => room.remove(o)); items.clear(); tents.forEach(o => room.remove(o)); tents.length = 0; itemsRef = S.items; S.items.forEach((x, i) => { const m = model(x.e.k, 1.7); m.position.copy(P(x.x, x.y, -28)); room.add(m); items.set(x, m); }); }
        S.items.forEach((x, i) => { const m = items.get(x); if (!m) return; if (x.got && m.visible) { m.visible = false; const tt = tent(i + 1); tt.position.copy(P(x.x, x.y - 6, -22)); tents.push(tt); h.burst(x.x, x.y, '#FFD23F', 18); } if (!x.got) m.rotation.z = Math.sin(t * 2 + i) * .15; });
        const cur = S.items[S.cur]; ring.visible = !!(cur && !cur.got); if (cur) { ring.position.copy(P(cur.x, cur.y, -24)); ring.scale.setScalar(1 + Math.sin(t * 6) * .08); }
        const f = Math.max(0, 1 - S.t / S.q.lim); timerS.visible = true; timerS.scale.x = Math.max(.001, f); timerS.position.x = -120 + 120 * f; timerS.material.color.set(f < .3 ? '#FF3B3B' : '#2EE6FF'); timerS.material.emissive.set(f < .3 ? '#FF3B3B' : '#2EE6FF');
      } else { ring.visible = false; timerS.visible = false; if (!play) { items.forEach(o => o.visible = false); tents.forEach(o => o.visible = false); } }
      const ev = quiz && S.q.ev; if (ev) { if (heroK !== ev.k) { hero.clear(); hero.add(model(ev.k, 4.2)); heroK = ev.k; } hero.visible = true; hero.position.copy(P(120, 122, 26)); hero.rotation.set(-.5 + Math.sin(t) * .15, Math.sin(t * .8) * .6, 0); } else hero.visible = false;
    }
  };
});
