import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cozy butter',
  cat: 'Toppings',
  sq: '#f6dccb',
  sw: ['#ffda74', '#ff9fae'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'A bed made of butter. A kitten sleeps under a patchwork quilt, with a bear, a pile of books and a mug of cocoa beside it.',
  k: 7,
  c: 16,
  depth: 0.24,
  reach: 0.66,
  pull: 0.4,
  rough: 0.5,
  cc: 1,
  wet: true,
  pop: 1.3,
  infl: 0.5,
  wisps: 'zzz',
  wispsAt: [0.3, 0.93, 0.6],
  snd: 'butter',
  glb: 'models/cozy_butter.glb',
  wide: 2.3,
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 0.8],
          [-1, 0, 0, 0.8],
          [0, 1, 0, 0.21],
          [0, -1, 0, 0.21],
          [0, 0, 1, 0.24],
          [0, 0, -1, 0.24],
        ],
        9,
      ),
    ),
  color: () => '#ffda74',
};
