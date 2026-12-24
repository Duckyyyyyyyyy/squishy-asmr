import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Candy butter',
  cat: 'Toppings',
  sq: '#ffe3ef',
  sw: ['#ffb3d0', '#7fcdf5'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'Butter foam under pink icing, where three gummy bears sit among swirl lollipops, wrapped candies, macarons and sprinkles.',
  k: 7,
  c: 16,
  depth: 0.24,
  reach: 0.66,
  pull: 0.4,
  rough: 0.5,
  cc: 0.15,
  pop: 1.3,
  infl: 0.5,
  snd: 'butter',
  glb: 'models/candy_butter.glb',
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
