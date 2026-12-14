/* Evidence Locker: 3D intake belts and lab bins for Enhanced mode. Drawing only. */
import F from '../shared/fx3d.js';
const COL = { FIREARMS: '#FF8A1F', TRACE: '#5BFF6A', DNA: '#FF3EA5', PRINTS: '#2EE6FF', DOCUMENTS: '#FFD23F', IMPRESSIONS: '#B07CC6', DIGITAL: '#7EC8E3' };
F.skin('evidence-locker', h => {
  const { THREE: T, scene, P, tex } = h;
  scene.background = new T.Color('#0c0d14'); scene.fog = new T.Fog('#0c0d14', 650, 1300);
  scene.add(new T.HemisphereLight(0xd8e4ff, 0x2a2018, 1.6)); const fillA = new T.PointLight(0x4fa8ff, 9000, 900, 2); fillA.position.set(-200, 120, 160); const fillB = new T.PointLight(0xff7ad0, 7000, 900, 2); fillB.position.set(220, -80, 160); scene.add(fillA, fillB);
  h.keyLight(scene, -120, 320, 480, 2.6, 240); for (let l = 0; l < 3; l++) { const sp = new T.SpotLight(0xfff4e0, 26000, 700, .32, .7, 2); sp.position.copy(P(l * 80 + 40, 40, 260)); sp.target.position.copy(P(l * 80 + 40, 150, -60)); scene.add(sp, sp.target); }
  const wall = h.box(900, 800, 10, h.mat('#ffffff', { map: h.rep(tex.brick(), 6, 6), roughness: .95, color: new T.Color('#6a6470') }), 0, 0, -220, scene); wall.receiveShadow = true;
  const floor = h.box(900, 10, 600, h.mat('#ffffff', { map: h.rep(tex.concrete(), 6, 4) }), 0, -210, -60, scene);
  const beltTex = []; const belts = [];
  for (let l = 0; l < 3; l++) {
    const t = tex.belt().clone(); t.needsUpdate = true; t.repeat.set(1, 232 / 128); beltTex.push(t);
    const b = h.box(72, 232, 8, h.mat('#d0d6e4', { map: t, roughness: .55, metalness: .1 }), 0, 0, 0, scene); b.position.copy(P(l * 80 + 40, 130, -64)); belts.push(b);
    for (const yy of [16, 244]) { const r = h.cyl(5, 5, 74, h.mat('#9aa3ad', { metalness: .8, roughness: .3 }), 0, 0, 0, scene, 14); r.rotation.z = Math.PI / 2; r.position.copy(P(l * 80 + 40, yy, -62)); }
  }
  for (let k = 0; k < 4; k++) { const r = h.box(6, 236, 34, h.mat('#ffffff', { map: tex.metal(), metalness: .75, roughness: .35, color: new T.Color('#c0c6ce') }), 0, 0, 0, scene); r.position.copy(P(k * 80, 130, -50)); const s = h.box(2, 230, 1, h.glow('#FFB020', .9), 0, 0, 0, scene); s.position.copy(P(k * 80, 130, -32.5)); s.castShadow = false; }
  const bins = [];
  for (let l = 0; l < 3; l++) {
    const g = new T.Group(); g.position.copy(P(l * 80 + 40, 275, -24)); scene.add(g);
    h.rbox(72, 58, 44, 3, h.mat('#15161d', { roughness: .5, metalness: .3 }), 0, 0, 0, g);
    const trim = h.box(70, 10, 2, h.glow('#ffffff', .55).clone(), 0, 23, 22.6, g);
    const plate = h.box(64, 36, 1, h.mat('#07080c', { roughness: .3 }), 0, -6, 22.4, g);
    const rim = h.box(70, 2, 44, h.glow('#ffffff', .5).clone(), 0, 29.5, 0, g);
    const light = new T.PointLight(0xffffff, 300, 120, 2); light.position.set(0, 10, 50); g.add(light);
    bins.push({ g, trim, rim, light, name: '' });
  }
  const item = new T.Group(); scene.add(item);
  const crate = h.rbox(64, 40, 28, 3, h.mat('#ffffff', { map: tex.cardboard(), roughness: .85 }), 0, 0, -14, item);
  const label = h.box(60, 30, .6, h.mat('#ffffff', { map: tex.paper(), roughness: .9 }), 0, -3, .2, item); label.castShadow = false;
  const tag = h.box(64, 6, 1, h.mat('#9A927E').clone(), 0, 17, .5, item);
  const nextBox = new T.Group(); scene.add(nextBox); h.rbox(26, 16, 12, 2, h.mat('#ffffff', { map: tex.cardboard() }), 0, 0, 0, nextBox); nextBox.position.copy(P(214, 50, -10)); nextBox.scale.setScalar(.8);
  const motes = h.dust(scene, 120, 400, 400, 200);
  const demo = { bins: ['TRACE', 'DNA', 'PRINTS'] };
  let lastLeft = null;
  return {
    update(g, S, mode, t, dt, play) {
      const st = S && play ? S : null, names = st ? st.bins : demo.bins;
      for (let l = 0; l < 3; l++) beltTex[l].offset.y = ((g.t || t) * 40 / 128) % 1;
      bins.forEach((b, l) => { const c = COL[names[l]] || '#888'; if (b.name !== names[l]) { b.name = names[l]; b.trim.material.color.set(c); b.trim.material.emissive.set(c); b.rim.material.color.set(c); b.rim.material.emissive.set(c); b.light.color.set(c); } });
      const c = st && st.cur;
      if (c) { item.visible = true; item.position.copy(P(c.x, c.y + 14, 0)); item.rotation.z = (c.x - (40 + c.lane * 80)) * -.004; item.rotation.x = c.fast ? -.08 : 0; tag.material.color.set(c.pri ? '#FF3B3B' : '#9A927E'); tag.material.emissive = new T.Color(c.pri ? '#FF3B3B' : '#000'); tag.material.emissiveIntensity = c.pri ? .6 + .4 * Math.sin(t * 10) : 0; }
      else if (!play) { item.visible = true; const y = 60 + ((t * 50) % 170); item.position.copy(P(120, y, 0)); item.rotation.z = 0; tag.material.color.set('#9A927E'); }
      else item.visible = false;
      nextBox.visible = !!(st && st.next); nextBox.rotation.y = t * 1.2; nextBox.rotation.x = .3;
      if (st) { if (lastLeft !== null && st.left !== lastLeft && st.fx && st.fx.length) { const f = st.fx[st.fx.length - 1]; if (f.t < .1) h.burst(f.x, 250, f.c, f.c === '#5BFF6A' ? 26 : 10); } lastLeft = st.left; }
    }
  };
});
