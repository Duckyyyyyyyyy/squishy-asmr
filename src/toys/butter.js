import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Butter',
  cat: 'Food',
  sq: '#ffe7a3',
  sw: ['#ffd45f', '#6b9fe6'],
  yaw: -0.38,
  pitch: 0.26,
  note: 'A stick of butter peeking out of its paper wrapper, tied with pink twine, with fresh curls on top and a slice cut off the end.',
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
  glb: 'models/classic_butter.glb',
  wide: 2.4,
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
