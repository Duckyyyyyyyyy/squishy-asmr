import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Steamed buns',
  cat: 'Food',
  sq: '#f7e6c8',
  sw: ['#fff3e2', '#d9a45a'],
  yaw: 0,
  pitch: 0.5,
  note: 'A bamboo basket fresh off the steam: a big sleepy bun, a piglet, a chick and a green one that tastes of pandan.',
  k: 6,
  c: 12,
  depth: 0.4,
  pull: 0.44,
  tug: 0.72,
  rough: 0.5,
  cc: 0.5,
  pop: 1.5,
  infl: 0.7,
  wet: true,
  snd: 'cheese',
  glb: 'models/steamed_buns.glb',
  wide: 1.9,
  wisps: 'steam',
  shape: () => star(sellip(0.95, 0.55, 0.95, 3)),
  color: () => '#fff3e2',
};
