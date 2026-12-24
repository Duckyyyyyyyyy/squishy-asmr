import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Milk toast',
  cat: 'Food',
  sq: '#f7dfb0',
  sw: ['#f7e6bf', '#c27a32'],
  yaw: 0,
  pitch: 0.1,
  note: 'Fluffy bread foam that takes its time. The slowest rise here, with a dry, airy hiss.',
  k: 3.5,
  c: 20,
  depth: 0.34,
  rough: 0.85,
  cc: 0.02,
  pop: 1.4,
  infl: 0.6,
  snd: 'toast',
  shape: () =>
    star(
      planes(
        [
          [0, -1, 0, 0.68],
          [-1, 0, 0, 0.7],
          [1, 0, 0, 0.7],
          [-0.62, 0.78, 0, 0.82],
          [0.62, 0.78, 0, 0.82],
          [0, 1, 0, 0.78],
          [0, 0, 1, 0.24],
          [0, 0, -1, 0.24],
        ],
        6,
      ),
    ),
  color: (p, n) => {
    const z = Math.abs(n.z);
    if (z < 0.7) return n.y > 0.3 ? '#b8692a' : '#c98038';
    return z < 0.88 ? '#ecd09a' : '#f8e8c3';
  },
  grain: 0.08,
};
