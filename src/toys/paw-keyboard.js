import { planes, star } from '../shapes/geometry.js';
import { kbCat } from './parts/keyboards.js';

/** @type {Toy} */
export default {
  name: 'Paw keyboard',
  cat: 'Keyboard',
  sq: '#ffe1ea',
  sw: ['#fad3df', '#e993b0'],
  yaw: 0,
  pitch: 0.8,
  note: 'A soft pink 75% keyboard with clear resin cat-paw keycaps (pink pads and toe beans inside) and cat faces on the big keys. Every press is a real keyboard press.',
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
  color: (p, n) => (n.y > 0.6 ? '#f4bcd0' : '#efb0c6'),
  decor: (sq) => kbCat(sq),
};
