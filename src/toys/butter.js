import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Butter',
  cat: 'Food',
  sq: '#ffe7a3',
  sw: ['#fbe08a', '#4a78c2'],
  yaw: 0.45,
  pitch: 0.18,
  note: 'Slow-rise butter foam in a crinkly paper wrapper. It sighs back up after every squeeze.',
  k: 7,
  c: 18,
  depth: 0.34,
  rough: 0.6,
  cc: 0.12,
  pop: 1.3,
  infl: 0.7,
  snd: 'butter',
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 0.86],
          [-1, 0, 0, 0.86],
          [0, 1, 0, 0.36],
          [0, -1, 0, 0.36],
          [0, 0, 1, 0.42],
          [0, 0, -1, 0.42],
        ],
        10,
      ),
    ),
  color: (p, n) => {
    const edge = -0.12 + 0.025 * Math.sin(p.y * 25) + 0.02 * Math.sin(p.z * 31);
    if (p.x < edge) {
      if (p.x > -0.62 && p.x < -0.5) return '#4a78c2';
      if (p.x > -0.68 && p.x < -0.65) return '#d6ae52';
      return '#f2ece0';
    }
    return n.y > 0.5 ? '#fde89c' : '#f8d676';
  },
};
