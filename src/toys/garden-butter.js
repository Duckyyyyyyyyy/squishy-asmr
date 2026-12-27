import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Garden butter',
  cat: 'Toppings',
  sq: '#e4f3c8',
  sw: ['#8cc94f', '#ff5f8f'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'A flower bed of piped roses and daisies, with a sunflower, a bee, a snail and a sleepy toadstool.',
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
  petals: ['#ff8fb5', '#ffd23f', '#ffffff', '#b491f0', '#ffb08a'],
  snd: 'butter',
  glb: 'models/garden_butter.glb',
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
