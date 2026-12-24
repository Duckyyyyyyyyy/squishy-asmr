import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Bean diva',
  cat: 'Characters',
  sq: '#ffc4d8',
  sw: ['#cc2a5c', '#ba74d6'],
  yaw: 0.4,
  pitch: 0.1,
  note: 'A glittery jelly bean in cat-eye glasses and a fluffy vest. Wobbly and sticky.',
  k: 70,
  c: 4,
  depth: 0.18,
  reach: 0.62,
  pull: 0.42,
  rough: 0.35,
  cc: 0.4,
  pop: 1.4,
  infl: 0.6,
  snd: 'cookie',
  glb: 'models/pink_vest.glb',
  shape: () => star(sellip(0.4, 0.86, 0.4, 2.6)),
  color: (p) => (p.y > 0.2 || p.y < -0.25 ? '#cc2a5c' : '#ba74d6'),
};
