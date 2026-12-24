import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Swiss cheese',
  cat: 'Food',
  sq: '#ffd36b',
  sw: ['#ffc63a', '#f2a01e'],
  yaw: -0.35,
  pitch: 0.3,
  note: 'A thick wedge of dough-soft cheese full of real holes, and someone small already lives in one. Slow and dense, with a muffled cheesy squish.',
  k: 4,
  c: 22,
  depth: 0.4,
  pull: 0.46,
  tug: 0.72,
  rough: 0.5,
  cc: 1,
  pop: 1.6,
  infl: 0.6,
  wet: true,
  snd: 'cheese',
  glb: 'models/swiss_cheese.glb',
  wide: 1.95,
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 0.6],
          [-1, 0, 0, 0.6],
          [0, 1, 0, 0.6],
          [0, -1, 0, 0.6],
          [0, 0, 1, 0.6],
          [0, 0, -1, 0.6],
        ],
        9,
      ),
    ),
  color: () => '#ffc63a',
};
