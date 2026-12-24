import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Squish keyboard',
  cat: 'Keyboard',
  sq: '#dfe4ee',
  sw: ['#ebe6d3', '#232325'],
  yaw: 0,
  pitch: 0.8,
  note: 'A soft 75% mechanical keyboard in cream, black and white, with sculpted keys. Every press is a real keyboard press.',
  k: 40,
  c: 10,
  depth: 0.2,
  pull: 0.32,
  tug: 0.6,
  rough: 0.5,
  cc: 1,
  pop: 1.2,
  infl: 0.4,
  wet: true,
  snd: 'keys',
  glb: 'models/squish_keyboard.glb',
  wide: 2.25,
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 1.01],
          [-1, 0, 0, 1.01],
          [0, 1, 0, 0.12],
          [0, -1, 0, 0.12],
          [0, 0, 1, 0.44],
          [0, 0, -1, 0.44],
        ],
        9,
      ),
      34,
    ),
  color: () => '#ebe6d3',
};
