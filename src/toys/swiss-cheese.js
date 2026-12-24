import { planes, spots, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Swiss cheese',
  cat: 'Food',
  sq: '#ffd36b',
  sw: ['#ffd35c', '#e99d2f'],
  yaw: -0.5,
  pitch: 0.22,
  note: 'A soft, dough-like cube of cheese with holes. Slow and dense, with a muffled cheesy squish.',
  k: 4,
  c: 22,
  depth: 0.4,
  rough: 0.5,
  cc: 0.18,
  pop: 1.6,
  infl: 0.6,
  snd: 'cheese',
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 0.6],
          [-1, 0, 0, 0.6],
          [0, 1, 0, 0.6],
          [0, -1, 0, 0.6],
          [0, 0, 1, 0.6],
          [0, 0, -1, 0.6],
        ],
        9,
      ),
    ),
  post: (g) => {
    const p = g.attributes.position.array,
      list = [];
    let s = 7;
    const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 16; k++) {
      const i = Math.floor((R() * p.length) / 3) * 3;
      list.push({ x: p[i], y: p[i + 1], z: p[i + 2], r: 0.06 + R() * 0.1, h: 0.05 + R() * 0.05 });
    }
    return { hole: spots(g, list, -1) };
  },
  color: (p, n, i, x) => {
    const h = x.hole[i];
    if (h > 0.05) return h > 0.6 ? '#df9a2f' : '#efb243';
    return n.y > 0.6 ? '#ffd860' : '#f9c74a';
  },
};
