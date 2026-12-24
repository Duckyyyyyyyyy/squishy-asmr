import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Owl scout',
  cat: 'Characters',
  sq: '#f3dc8c',
  sw: ['#e8b82c', '#55583f'],
  yaw: 0.4,
  pitch: 0.1,
  note: 'A sleepy owl in a pocket vest. Springy foam with a soft squeeze.',
  k: 55,
  c: 5,
  depth: 0.17,
  reach: 0.62,
  pull: 0.42,
  rough: 0.6,
  cc: 0.1,
  pop: 1.4,
  infl: 0.5,
  snd: 'capy',
  glb: 'models/owl_adventurer.glb',
  shape: () => star(sellip(0.42, 0.86, 0.4, 2.6)),
  color: (p) => (p.y > 0.3 ? '#c4a890' : p.y > -0.3 ? '#54543f' : '#e8b82c'),
};
