import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cream mochi',
  cat: 'New',
  sq: '#ffe3e6',
  sw: ['#ffc4ce', '#fffaf0'],
  yaw: -0.3,
  pitch: 0.25,
  note: 'A gooey daifuku, dusted white and cut open to show the strawberries and cream inside. It melts between your fingers with a sticky crackle.',
  k: 2.2,
  c: 12,
  depth: 0.46,
  pull: 0.46,
  tug: 0.72,
  rough: 0.32,
  cc: 1,
  pop: 1.6,
  infl: 0.6,
  wet: true,
  snd: 'mochi',
  glb: 'models/cream_mochi.glb',
  wide: 1.85,
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 0.72],
          [-1, 0, 0, 0.72],
          [0, 1, 0, 0.62],
          [0, -1, 0, 0.62],
          [0, 0, 1, 0.68],
          [0, 0, -1, 0.68],
        ],
        4,
      ),
    ),
  color: () => '#ffc4ce',
};
