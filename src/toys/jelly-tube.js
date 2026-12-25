import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Jelly tube',
  cat: 'New',
  sq: '#fff3b0',
  sw: ['#ffd400', '#fff8d6'],
  yaw: -0.35,
  pitch: 0.12,
  note: 'A squeezy tube of golden gel with stars and bubbles floating inside. Thick, glossy squelches and tacky clicks.',
  k: 35,
  c: 6,
  depth: 0.3,
  pull: 0.46,
  tug: 0.72,
  rough: 0.3,
  cc: 0.6,
  pop: 1.5,
  infl: 0.9,
  jelly: 0.55,
  sealed: true,
  snd: 'tube',
  glb: 'models/jelly_tube.glb',
  wide: 0.98,
  shape: () => star(sellip(0.34, 0.86, 0.25, 5), 24),
  color: () => '#ffd400',
};
