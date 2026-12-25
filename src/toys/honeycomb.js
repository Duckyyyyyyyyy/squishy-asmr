import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Honeycomb',
  cat: 'Food',
  sq: '#ffdf8e',
  sw: ['#ffb11c', '#f3a92c'],
  yaw: -0.2,
  pitch: 0.16,
  note: 'A slab of soft comb, every cell full. Squeeze it and the honey runs out in long slow drops.',
  k: 5,
  c: 18,
  depth: 0.38,
  pull: 0.5,
  tug: 0.72,
  rough: 0.45,
  cc: 1,
  pop: 1.6,
  infl: 0.6,
  wet: true,
  snd: 'honey',
  ooze: true,
  glb: 'models/honeycomb.glb',
  shape: () => star(sellip(0.95, 0.78, 0.4, 4)),
  color: () => '#ffb11c',
};
