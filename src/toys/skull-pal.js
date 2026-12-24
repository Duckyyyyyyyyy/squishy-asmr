import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Skull pal',
  cat: 'Characters',
  sq: '#dccbf2',
  sw: ['#a868c0', '#ded4c4'],
  yaw: 0.4,
  pitch: 0.1,
  note: 'A tired pal in a chunky knit with a skull belt. Tacky and slow.',
  k: 40,
  c: 7,
  depth: 0.17,
  reach: 0.62,
  pull: 0.42,
  rough: 0.6,
  cc: 0.1,
  pop: 1.5,
  infl: 0.5,
  snd: 'paw',
  glb: 'models/purple_skull_belt.glb',
  shape: () => star(sellip(0.42, 0.86, 0.4, 2.6)),
  color: (p) => (p.y > 0.3 ? '#a868c0' : p.y > -0.25 ? '#ded4c4' : '#96683e'),
};
