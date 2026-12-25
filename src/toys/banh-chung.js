import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Bánh chưng',
  cat: 'New',
  sq: '#d7e6b4',
  sw: ['#6f9a3f', '#d4141f'],
  yaw: -0.5,
  pitch: 0.62,
  note: 'A square Tết rice cake wrapped in green leaves and tied with bamboo string. Dense and heavy, with a leafy crackle.',
  k: 4,
  c: 24,
  depth: 0.36,
  pull: 0.4,
  tug: 0.7,
  rough: 0.5,
  cc: 0.8,
  pop: 1.6,
  infl: 0.6,
  wet: true,
  snd: 'leaf',
  glb: 'models/banh_chung.glb',
  wide: 1.65,
  shape: () => star(sellip(0.9, 0.45, 0.9, 5)),
  color: () => '#6f9a3f',
};
