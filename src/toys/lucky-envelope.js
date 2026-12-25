import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Lucky envelope',
  cat: 'New',
  sq: '#ffc9b8',
  sw: ['#e0252c', '#f7c548'],
  yaw: -0.25,
  pitch: 0.1,
  note: 'A puffy red lì xì packed with coins. Every squeeze jingles, and popping it is very lucky.',
  k: 16,
  c: 9,
  depth: 0.32,
  pull: 0.44,
  tug: 0.72,
  rough: 0.42,
  cc: 1,
  pop: 1.3,
  infl: 1,
  wet: true,
  coins: true,
  snd: 'lixi',
  glb: 'models/lucky_envelope.glb',
  shape: () => star(sellip(0.6, 0.95, 0.24, 4)),
  color: () => '#e0252c',
};
