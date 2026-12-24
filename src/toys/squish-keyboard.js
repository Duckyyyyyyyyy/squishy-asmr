import { planes, star } from '../shapes/geometry.js';
import { kb75 } from './parts/keyboards.js';

/** @type {Toy} */
export default {
  name: 'Squish keyboard',
  cat: 'Keyboard',
  sq: '#dfe4ee',
  sw: ['#ebe6d3', '#232325'],
  yaw: 0,
  pitch: 0.8,
  note: 'A soft 75% mechanical keyboard in cream, black and white. Every press is a real keyboard press.',
  k: 40,
  c: 10,
  depth: 0.2,
  rough: 0.5,
  cc: 0.3,
  pop: 1.2,
  infl: 0.4,
  snd: 'keys',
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
  color: (p, n) => (n.y > 0.6 ? '#e6e0c8' : '#d6cfb6'),
  decor: (sq) => kb75(sq),
};
