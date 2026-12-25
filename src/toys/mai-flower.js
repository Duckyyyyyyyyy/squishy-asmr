import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Mai flower',
  cat: 'New',
  sq: '#ffeaa3',
  sw: ['#ffcf2a', '#f0791f'],
  yaw: -0.2,
  pitch: 0.12,
  note: 'The yellow flower of the southern New Year, fat and soft, with springy stamens in the middle.',
  k: 12,
  c: 9,
  depth: 0.34,
  pull: 0.5,
  tug: 0.72,
  rough: 0.45,
  cc: 0.7,
  pop: 1.3,
  infl: 0.9,
  wet: true,
  snd: 'mochi',
  glb: 'models/mai_flower.glb',
  shape: () => star(sellip(0.9, 0.9, 0.25, 2)),
  color: () => '#ffcf2a',
};
