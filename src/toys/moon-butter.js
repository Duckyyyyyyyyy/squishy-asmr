import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Moon butter',
  cat: 'Toppings',
  sq: '#ddd6fb',
  sw: ['#4a4bb0', '#ffd24a'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'A night sky with clouds piled on top. The moon dozes in its nightcap beside a sleeping rabbit and a little star.',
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
  wisps: 'stars',
  snd: 'butter',
  glb: 'models/moon_butter.glb',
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
  color: () => '#7a6bd0',
};
