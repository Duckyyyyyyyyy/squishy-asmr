import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Matcha butter',
  cat: 'Toppings',
  sq: '#e3edc6',
  sw: ['#a9c66c', '#ff9db6'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'Matcha butter under cream and green tea sauce, with dango, taiyaki, a mochi rabbit and a strawberry daifuku.',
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
  petals: ['#ffd3e0', '#ffb3ca', '#fff2f6'],
  snd: 'butter',
  glb: 'models/matcha_butter.glb',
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
  color: () => '#bdd488',
};
