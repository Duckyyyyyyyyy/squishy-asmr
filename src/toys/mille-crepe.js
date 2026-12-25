import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Mille crepe',
  cat: 'Food',
  sq: '#ffe6bd',
  sw: ['#f7d38d', '#fffaf0'],
  yaw: -0.45,
  pitch: 0.34,
  note: 'Fifteen thin crepes with cream between every one. Squeeze a corner and the layers slide over each other.',
  k: 5,
  c: 16,
  depth: 0.42,
  pull: 0.44,
  tug: 0.72,
  rough: 0.5,
  cc: 1,
  pop: 1.5,
  infl: 0.6,
  wet: true,
  snd: 'cheese',
  slide: Array.from({ length: 14 }, (_, k) => ((k + 1) / 15) * 0.655),
  glb: 'models/mille_crepe.glb',
  wide: 1.6,
  shape: () => star(sellip(1, 0.5, 0.8, 3)),
  color: () => '#f7d38d',
};
