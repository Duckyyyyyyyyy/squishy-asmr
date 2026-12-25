import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Star jelly ball',
  cat: 'New',
  sq: '#ffe2b8',
  sw: ['#ffa31a', '#fff3c9'],
  yaw: 0,
  pitch: 0.2,
  note: 'A clear honey-jelly ball with puffy gold stars and tiny bubbles floating inside. Wet, gushy squelches with a sticky crackle.',
  k: 45,
  c: 4,
  depth: 0.36,
  pull: 0.46,
  tug: 0.72,
  rough: 0.2,
  cc: 1,
  pop: 1.4,
  infl: 1,
  jelly: 0.52,
  sealed: true,
  snd: 'taba',
  glb: 'models/star_jelly_ball.glb',
  wide: 1.62,
  shape: () => star(sellip(0.74, 0.68, 0.74, 2)),
  color: () => '#ffa31a',
};
