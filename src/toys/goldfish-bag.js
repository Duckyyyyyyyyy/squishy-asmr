import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Goldfish bag',
  cat: 'New',
  sq: '#b5e2f2',
  sw: ['#7fd3ee', '#ff7a1e'],
  yaw: 0,
  pitch: 0.08,
  note: 'Three little goldfish from the fair, in a bag of water tied with a red ribbon. Squeeze it and they dart about.',
  k: 60,
  c: 4,
  depth: 0.34,
  pull: 0.44,
  tug: 0.72,
  rough: 0.12,
  cc: 1,
  pop: 1.5,
  infl: 1,
  jelly: 0.28,
  sealed: true,
  snd: 'water',
  glb: 'models/goldfish_bag.glb',
  swim: {
    tall: 98.5,
    fish: [
      { at: [-9, -8.25, 6], size: 0.95, to: -1 },
      { at: [9, -24.25, -5], size: 0.82, to: 1 },
      { at: [13, 1.75, 5], size: 0.5, to: -1 },
    ],
  },
  shape: () => star(sellip(0.62, 0.8, 0.45, 2)),
  color: () => '#7fd3ee',
};
