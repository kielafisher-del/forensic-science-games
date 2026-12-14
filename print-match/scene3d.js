/* Print Match: 3D print cards on a lit comparison desk for Enhanced mode. Drawing only. Prints are computer-generated. */
import F from '../shared/fx3d.js';
const T = F.THREE;
F.skin('print-match', h => {
  const { scene, P } = h;
  scene.background = new T.Color(0x0a1220); scene.fog = new T.Fog(0x0a1220, 700, 1500);
  scene.add(new T.HemisphereLight(0xcfe0ff, 0x1a1820, 1.2)); F.keyLight(scene, -160, 300, 520, 2.4, 260);
  F.box(900, 700, 10, F.mat('#ffffff', { map: F.rep(F.TEX.wall(215, 22), 6, 5), roughness: .9 }), 0, 0, -160, scene);
  const desk = F.box(300, 380, 8, F.mat('#ffffff', { map: F.rep(F.TEX.felt(), 2, 3), roughness: .95 }), 0, 0, 0, scene); desk.position.copy(P(120, 170, -40));
  const lamp = new T.SpotLight(0xfff2d8, 70000, 1400, .55, .6, 2); lamp.position.set(-120, 200, 360); lamp.target.position.set(0, 20, -30); scene.add(lamp, lamp.target);
  const paper = () => F.mat('#ffffff', { map: F.TEX.paper(), roughness: .9 });
  const mkTex = () => { const t = new T.CanvasTexture(document.createElement('canvas')); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  /* classify card */
  const big = new T.Group(); scene.add(big); F.rbox(116, 144, 4, 2, paper(), 0, 0, 0, big); const bigTex = mkTex(); const bigP = new T.Mesh(new T.PlaneGeometry(112, 140), new T.MeshStandardMaterial({ map: bigTex, roughness: .85 })); bigP.position.z = 2.2; big.add(bigP); big.position.copy(P(120, 108, -4));
  const keys = [0, 1, 2].map(i => { const k = F.rbox(72, 40, 12, 6, F.mat('#141B33', { roughness: .35, metalness: .2 }).clone(), 0, 0, 0, scene); k.position.copy(P(i * 80 + 40, 284, -7)); return k; });
  /* match mode */
  const lat = new T.Group(); scene.add(lat); F.rbox(76, 76, 3, 2, F.mat('#D6C496', { roughness: .9 }), 0, 0, 0, lat); const latTex = mkTex(); const latP = new T.Mesh(new T.PlaneGeometry(72, 72), new T.MeshStandardMaterial({ map: latTex, roughness: .9 })); latP.position.z = 1.7; lat.add(latP); lat.position.copy(P(46, 70, -3));
  const cs = [[18, 116], [126, 116], [18, 218], [126, 218]];
  const ex = cs.map(([x, y]) => { const g = new T.Group(); const fr = F.rbox(102, 100, 3, 3, F.mat('#26304F', { roughness: .4, emissive: new T.Color('#000') }).clone(), 0, 0, -1.5, g); F.box(98, 96, 3, paper(), 0, 0, 0, g); const tx = mkTex(); const pl = new T.Mesh(new T.PlaneGeometry(76, 95), new T.MeshStandardMaterial({ map: tx, roughness: .85 })); pl.position.set(-8 + 11 + 38 - 49 + 8, 0, 1.6); g.add(pl); g.position.copy(P(x + 48, y + 47, -3)); scene.add(g); return { g, fr, tx }; });
  const lens = new T.Group(); F.mesh(new T.TorusGeometry(22, 3, 12, 40), F.mat('#20242c', { metalness: .6, roughness: .3 }), 0, 0, 0, lens); F.mesh(new T.CircleGeometry(21, 32), F.mat('#cfefff', { transparent: true, opacity: .16, roughness: .02 }), 0, 0, 0, lens); F.cyl(3, 3.6, 40, '#3a2a1a', 0, -40, 0, lens, 10); scene.add(lens); lens.rotation.z = .6;
  const timer = F.box(240, 4, 4, F.glow('#2EE6FF', 1.6).clone(), 0, 0, 0, scene); timer.position.copy(P(120, 318, -2));
  const demo = new T.Group(); scene.add(demo); ['loop', 'whorl', 'arch'].forEach((ty, i) => { const c = F.rbox(64, 80, 3, 2, F.mat('#ffffff', { map: F.TEX.print(i + 21, ty) }), 0, 0, 0, demo); c.position.copy(P(50 + i * 70, 160, -10)); c.userData.i = i; });
  const setCv = (tex, cv) => { if (tex.image !== cv) { tex.image = cv; tex.needsUpdate = true; } };
  const C = { on: new T.Color('#2a6cff'), good: new T.Color('#1fbf4c'), bad: new T.Color('#d0283b'), off: new T.Color('#141B33'), blk: new T.Color('#000') };
  let lastRes = null;
  return {
    update(g, S, mode, t, dt, play) {
      const on = play && S; demo.visible = !on; demo.children.forEach(c => { c.rotation.y = Math.sin(t + c.userData.i) * .4; });
      const cls = on && S.mode === 'class', mt = on && S.mode === 'match';
      big.visible = !!cls; keys.forEach(k => k.visible = !!cls); lat.visible = !!mt; ex.forEach(e => e.g.visible = !!mt); lens.visible = !on || !!mt;
      if (!on) { lens.position.copy(P(120 + Math.sin(t * .7) * 60, 150, 40)); lens.scale.setScalar(1); }
      if (cls) { setCv(bigTex, S.img); big.rotation.y = Math.sin(t * .8) * .06; const rv = S.ph === 'rev';
        keys.forEach((k, i) => { const good = rv && ['LOOP', 'WHORL', 'ARCH'][i] === S.ans, bad = rv && S.pick === i && !S.ok, sel = S.sel === i && !rv; const st = good ? 'good' : bad ? 'bad' : sel ? 'on' : ''; k.material.color.copy(st ? C[st] : C.off); k.material.emissive = st ? C[st] : C.blk; k.material.emissiveIntensity = st === 'on' ? .45 + .25 * Math.sin(t * 6) : .7; k.position.z += ((st ? 4 : 0) - 7 - k.position.z) * .25; }); }
      if (mt) { setCv(latTex, S.lat); const c = S.crop; latTex.repeat.set(c.r * 2 / 56, c.r * 2 / 70); latTex.offset.set(Math.max(0, c.x - c.r) / 56, 1 - (Math.max(0, c.y - c.r) + c.r * 2) / 70);
        lens.position.copy(P(46 + Math.sin(t * .9) * 8, 70 + Math.cos(t * 1.1) * 8, 30)); lens.scale.setScalar(.8);
        ex.forEach((e, i) => { setCv(e.tx, S.ex[i]); const rv = S.ph === 'rev', gd = rv && i === S.ans, bd = rv && S.pick === i && !S.ok, sel = S.sel === i && !rv; const st = gd ? 'good' : bd ? 'bad' : sel ? 'on' : ''; e.fr.material.color.copy(st ? C[st] : new T.Color('#26304F')); e.fr.material.emissive = st ? C[st] : C.blk; e.fr.material.emissiveIntensity = st === 'on' ? .5 + .3 * Math.sin(t * 6) : .8; e.g.position.z += ((st ? 6 : 0) - 3 - e.g.position.z) * .25; }); }
      const f = on && S.ph === 'ask' ? Math.max(0, 1 - S.t / S.lim) : 0; timer.visible = f > 0; timer.scale.x = Math.max(.001, f); timer.position.x = -120 + 120 * f; timer.material.color.set(f < .3 ? '#FF3B3B' : '#2EE6FF'); timer.material.emissive.set(f < .3 ? '#FF3B3B' : '#2EE6FF');
      if (on && S.ph === 'rev' && lastRes !== S.round) { lastRes = S.round; if (S.ok) h.burst(120, 150, '#5BFF6A', 30); }
    }
  };
});
