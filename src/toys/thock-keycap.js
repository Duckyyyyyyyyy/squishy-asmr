import { planes, spots, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Thock keycap',
  cat: 'Keyboard',
  sq: '#e6defc',
  sw: ['#d8cbff', '#9b87f5'],
  yaw: 0.5,
  pitch: 0.5,
  note: 'A giant squishy keycap. Press it for a deep, creamy thock like a high-end keyboard.',
  k: 30,
  c: 9,
  depth: 0.28,
  rough: 0.42,
  cc: 0.25,
  pop: 1.2,
  infl: 0.6,
  snd: 'keycap',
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
  post: (g) => ({ dish: spots(g, [{ x: 0, z: 0, r: 0.4, h: 0.05, ny: 0.8 }], -1) }),
  color: (p, n, i, x) => (x.dish[i] > 0.05 ? '#d8cbff' : n.y > 0.7 ? '#cdbdff' : '#b7a3fb'),
};
