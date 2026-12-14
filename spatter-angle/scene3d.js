/* Spatter Angle: 3D measuring bench for Enhanced mode. Drawing only, non-graphic. */
import F from '../shared/fx3d.js';
const T = F.THREE;
F.skin('spatter-angle', h => {
  const { scene, P } = h;
  const Q = F.quizRoom(h, { bg: 0x140a12, wallTex: F.TEX.wall(340, 22), deskTex: F.TEX.wood(), lamp: 0xffc8d8 });
  const ruler = new T.Group(); F.box(200, 10, 2, F.mat('#e9dfb8', { roughness: .6 }), 0, 0, 0, ruler); for (let i = 0; i <= 20; i++) F.box(.8, i % 5 ? 3 : 6, .6, '#222', -100 + i * 10, 2.5 - (i % 5 ? 1.5 : 0), 1.2, ruler); ruler.position.copy(P(120, 200, -2)); scene.add(ruler);
  const drops = new T.Group(); scene.add(drops);
  const dm = F.mat('#8a1a24', { roughness: .25, metalness: .05 });
  for (let i = 0; i < 5; i++) { const d = F.sph(5 + i, dm, 0, 0, 0, drops); d.scale.set(1, 1.6 + i * .3, .35); d.position.copy(P(50 + i * 36, 150 - i * 6, -14)); d.rotation.z = -.4 - i * .12; }
  const sv = F.cyl(.6, .6, 260, F.glow('#ff4d6d', 1.2), 0, 0, 0, scene, 6); sv.position.copy(P(120, 120, 20)); sv.rotation.z = -.7;
  return {
    update(g, S, mode, t, dt, play) {
      const quiz = play && S && S.q && (S.ph === 'ask' || S.ph === 'rev');
      Q.exhibit.visible = !!quiz; Q.setKeys(S, quiz, t); ruler.visible = !!quiz;
      drops.visible = !play; sv.visible = !play; drops.rotation.y = Math.sin(t * .5) * .3; sv.rotation.z = -.7 + Math.sin(t * .6) * .1;
    }
  };
});
