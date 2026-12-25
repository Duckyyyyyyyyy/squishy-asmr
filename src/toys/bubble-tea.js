import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Bubble tea',
  cat: 'Food',
  sq: '#f6dcc0',
  sw: ['#c98a55', '#4a2a1c'],
  yaw: 0,
  pitch: 0.14,
  note: 'A squeezy cup of milk tea with a heap of chewy pearls. Poke a pearl and it pops.',
  k: 40,
  c: 5,
  depth: 0.34,
  pull: 0.44,
  tug: 0.72,
  rough: 0.2,
  cc: 1,
  pop: 1.4,
  infl: 0.9,
  jelly: 0.42,
  sealed: true,
  snd: 'taba',
  pearls: true,
  glb: 'models/bubble_tea.glb',
  shape: () => star(sellip(0.55, 0.9, 0.55, 3)),
  color: () => '#c98a55',
};
