import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cream mochi',
  cat: 'New',
  sq: '#fff6d9',
  sw: ['#fff1c4', '#f4d98a'],
  yaw: 0.4,
  pitch: 0.25,
  note: 'A huge, gooey dough block that melts between your fingers. The sticky crackle from your own recording.',
  k: 2.2,
  c: 12,
  depth: 0.46,
  rough: 0.32,
  cc: 0.45,
  pop: 1.6,
  infl: 0.6,
  snd: 'mochi',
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
  color: (p, n) => (n.y > 0.5 ? '#fff3cc' : '#fbe7ae'),
};
