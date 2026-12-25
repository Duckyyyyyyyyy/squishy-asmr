import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Burger',
  cat: 'Food',
  sq: '#ffdca3',
  sw: ['#e7a04c', '#6fbf3c'],
  yaw: -0.12,
  pitch: 0.16,
  note: 'A sleepy cheeseburger, stacked high. Press the bun and everything inside slips about.',
  k: 7,
  c: 12,
  depth: 0.42,
  pull: 0.44,
  tug: 0.75,
  rough: 0.5,
  cc: 1,
  pop: 1.5,
  infl: 0.7,
  wet: true,
  snd: 'toast',
  slide: [0.22, 0.39, 0.51, 0.58],
  glb: 'models/burger.glb',
  wide: 1.85,
  shape: () => star(sellip(0.95, 0.72, 0.95, 2.4)),
  color: () => '#e7a04c',
};
