import { sellip, spots, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cookie ball',
  cat: 'New',
  sq: '#fbf3c4',
  sw: ['#f6eaa0', '#5a3b22'],
  yaw: 0.2,
  pitch: 0.2,
  note: 'A glossy jelly ball speckled with cookie bits. Squishy and tacky, with little crackles.',
  k: 20,
  c: 7,
  depth: 0.32,
  rough: 0.28,
  cc: 0.6,
  pop: 1.3,
  infl: 0.9,
  snd: 'cookie',
  shape: () => star(sellip(0.72, 0.7, 0.72, 2)),
  post: (g) => {
    const p = g.attributes.position.array,
      list = [];
    let s = 11;
    const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 40; k++) {
      const i = Math.floor((R() * p.length) / 3) * 3;
      list.push({ x: p[i], y: p[i + 1], z: p[i + 2], r: 0.05 + R() * 0.04, h: 0.01 });
    }
    return { dot: spots(g, list, 1) };
  },
  color: (p, n, i, x) => (x.dot[i] > 0.05 ? '#5a3b22' : '#f6eaa0'),
};
