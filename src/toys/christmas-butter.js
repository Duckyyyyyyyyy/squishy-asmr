import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Christmas butter',
  cat: 'Toppings',
  sq: '#ffdcd8',
  sw: ['#a9d9f5', '#e0313a'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'Slow-rise butter foam hugged by a sleepy Santa and a reindeer, with an elf, snowballs and Christmas candies on its snowy top.',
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
  glb: 'models/christmas_butter.glb',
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
  color: (p, n) => (n.y > 0.5 ? '#fbfdff' : '#a9d9f5'),
};
