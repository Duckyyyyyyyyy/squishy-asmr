import { star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Crunchy durian',
  cat: 'New',
  sq: '#fff0a6',
  sw: ['#ffd21f', '#e0a800'],
  yaw: 0.3,
  pitch: 0.25,
  note: 'A spiky durian full of crunchy beads. Every squeeze crackles and crunches.',
  k: 9,
  c: 16,
  depth: 0.3,
  rough: 0.5,
  cc: 0.3,
  pop: 1.4,
  infl: 0.6,
  snd: 'durian',
  shape: () => {
    const D = [],
      n = 46,
      ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n,
        r = Math.sqrt(1 - y * y);
      D.push([Math.cos(ga * i) * r, y, Math.sin(ga * i) * r]);
    }
    return star((d) => {
      let s = 0;
      for (const [x, y, z] of D) {
        const t = d.x * x + d.y * y + d.z * z;
        if (t > 0.93) s = Math.max(s, (t - 0.93) / 0.07);
      }
      return (0.66 + 0.13 * s * s) * (d.y < 0 ? 0.9 : 1);
    }, 28);
  },
  color: (p) => {
    const r = Math.hypot(p.x, p.y / 0.9, p.z);
    return r > 0.75 ? '#f2b705' : r > 0.7 ? '#ffcb12' : '#ffd52e';
  },
};
