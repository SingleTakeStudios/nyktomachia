// The shots of the teaser "Signature required". The walk to the door is a scene of the game: `doorstep`, in src/story/cutscenes.door.ts.
const walk = (n, s) => ({
  region: 'capital',
  s,
  warm: 0.4,
  go(g, i, k) {
    k.start(121);
  },
  roll(g, i, k) {
    k.scene('doorstep', n);
  },
});
/** A landmark under its ship. */
const under = (region, m, hour, eye, aim, fov) => ({
  region,
  s: 3,
  warm: 1.2,
  go(g, i, k) {
    k.start(m);
    g.world.sky.hour = hour;
    g.placeCouple(eye[0], eye[2], 0);
    for (const h of [g.player, g.partner]) h.rig.root.visible = false;
    g.world.prewarm(g.player.pos.clone().set(eye[0], 0, eye[2]));
    const y = Math.max(0, g.world.height(eye[0], eye[2]));
    k.cam(t => [
      eye[0],
      y + eye[1],
      eye[2],
      aim[0],
      y + aim[1] + t * 4,
      aim[2],
      fov,
    ]);
  },
});
var SHOTS = {
  s_feet: walk(0, 5),
  s_box: walk(1, 4.2),
  s_back: walk(2, 4.6),
  s_face: walk(3, 4.4),
  s_hall: walk(4, 8.6),
  eiffel: under('paris', 95, 19.4, [-1540, 62, 590], [-1871, 165, 189], 50),
  ben: under('london', 90, 19.6, [-960, 2, 640], [-1045, 60, 533], 58),
};
