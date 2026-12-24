import { sellip, spots, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cat paw',
  cat: 'Animals',
  sq: '#e7d8ff',
  sw: ['#fff4ea', '#ff9fb6'],
  yaw: 0,
  pitch: 0.6,
  note: 'A super-soft silicone paw with toe beans. Tacky and stretchy, with a soft sticky squish.',
  k: 28,
  c: 6,
  depth: 0.32,
  rough: 0.42,
  cc: 0.4,
  pop: 1.3,
  infl: 0.9,
  snd: 'paw',
  shape: () => {
    const g = star(sellip(0.82, 0.46, 0.82, 2.4));
    const p = g.attributes.position.array;
    for (let i = 1; i < p.length; i += 3) if (p[i] < 0) p[i] *= 0.55;
    return g;
  },
  post: (g) => ({
    pad: spots(
      g,
      [
        { x: 0, z: 0.14, r: 0.3, sx: 0.85, h: 0.07, ny: 0.25 },
        { x: -0.46, z: -0.24, r: 0.14, h: 0.06, ny: 0.25 },
        { x: -0.17, z: -0.46, r: 0.14, h: 0.06, ny: 0.25 },
        { x: 0.17, z: -0.46, r: 0.14, h: 0.06, ny: 0.25 },
        { x: 0.46, z: -0.24, r: 0.14, h: 0.06, ny: 0.25 },
      ],
      1,
    ),
  }),
  color: (p, n, i, x) => (x.pad[i] > 0.08 ? '#ff9fb6' : p.x > 0.35 && p.z > 0.15 && p.y > -0.1 ? '#f6bd82' : '#fff4ea'),
};
