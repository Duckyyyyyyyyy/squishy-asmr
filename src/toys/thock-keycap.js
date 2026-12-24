import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Thock keycap',
  cat: 'Keyboard',
  sq: '#e6defc',
  sw: ['#d8cbff', '#9b87f5'],
  yaw: 0.55,
  pitch: 0.42,
  note: 'A giant squishy keycap on its own switch, with a paw print on top. Press it for a deep, creamy thock like a high-end keyboard.',
  k: 30,
  c: 9,
  depth: 0.28,
  pull: 0.46,
  tug: 0.72,
  rough: 0.42,
  cc: 1,
  pop: 1.2,
  infl: 0.6,
  wet: true,
  snd: 'keycap',
  glb: 'models/thock_keycap.glb',
  wide: 1.6,
  shape: () =>
    star(
      planes(
        [
          [0, 1, 0, 0.34],
          [0, -1, 0, 0.34],
          [1, 0.3, 0, 0.62],
          [-1, 0.3, 0, 0.62],
          [0, 0.3, 1, 0.62],
          [0, 0.3, -1, 0.62],
        ],
        9,
      ),
    ),
  color: () => '#d8cbff',
};
