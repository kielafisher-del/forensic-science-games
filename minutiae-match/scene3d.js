/* Minutiae Match: 3D comparison bench for Enhanced mode. Drawing only. */
import F from '../shared/fx3d.js';
const T = F.THREE;
F.skin('minutiae-match', h => {
  const { scene, P } = h;
  const Q = F.quizRoom(h, { bg: 0x0a1424, wallTex: F.TEX.tile(), deskTex: F.TEX.felt(), lamp: 0x9fe8ff });
  const cards = new T.Group(); scene.add(cards);
  ['loop', 'whorl', 'arch'].forEach((ty, i) => { const c = F.rbox(70, 90, 3, 2, F.mat('#ffffff', { map: F.TEX.print(i + 3, ty), roughness: .8 }), 0, 0, 0, cards); c.position.copy(P(50 + i * 70, 150, -10)); c.userData.i = i; });
  const lens = new T.Group(); F.mesh(new T.TorusGeometry(22, 3, 12, 40), F.mat('#222831', { metalness: .6, roughness: .3 }), 0, 0, 0, lens); F.mesh(new T.CircleGeometry(21, 32), F.mat('#cfefff', { transparent: true, opacity: .18, roughness: .02, metalness: .3 }), 0, 0, 0, lens); const handle = F.cyl(3, 3.6, 40, '#3a2a1a', 0, -40, 0, lens, 10); scene.add(lens);
  return {
    update(g, S, mode, t, dt, play) {
      const quiz = play && S && S.q && (S.ph === 'ask' || S.ph === 'rev');
      Q.exhibit.visible = !!quiz; Q.setKeys(S, quiz, t);
      cards.visible = !play; cards.children.forEach(c => { c.rotation.y = Math.sin(t + c.userData.i) * .35; c.position.z = -10 + Math.sin(t * 1.4 + c.userData.i) * 6; });
      lens.visible = !play || (quiz && S.q.prompt === ''); if (!play) { lens.position.copy(P(120 + Math.sin(t * .7) * 70, 140 + Math.cos(t * .9) * 20, 30)); lens.rotation.z = .5; }
      else if (lens.visible) { lens.position.copy(P(38 + Math.sin(t * .8) * 12, 76 + Math.cos(t) * 10, 34)); lens.rotation.z = .6; lens.scale.setScalar(.75); }
      if (!play) lens.scale.setScalar(1);
    }
  };
});
