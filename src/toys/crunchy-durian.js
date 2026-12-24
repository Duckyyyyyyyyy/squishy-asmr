import { star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Crunchy durian',
  cat: 'New',
  sq: '#fff0a6',
  sw: ['#d9bf3c', '#ffc52e'],
  yaw: -0.05,
  pitch: 0.15,
  note: 'A thorny durian, split open to show its creamy golden fruit. Every squeeze crackles and crunches.',
  k: 9,
  c: 16,
  depth: 0.3,
  pull: 0.46,
  tug: 0.72,
  rough: 0.5,
  cc: 1,
  pop: 1.4,
  infl: 0.6,
  wet: true,
  snd: 'durian',
  glb: 'models/crunchy_durian.glb',
  wide: 1.5,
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
  color: () => '#d9bf3c',
};
