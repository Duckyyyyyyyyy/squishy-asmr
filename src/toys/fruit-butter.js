import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Fruit butter',
  cat: 'Toppings',
  sq: '#fff1c2',
  sw: ['#fffaf0', '#c8101c'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'Butter foam under thick cream and strawberry sauce, piled with ripe strawberries, orange and kiwi slices, blueberries and blackberries.',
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
  snd: 'butter',
  glb: 'models/fruit_butter.glb',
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
