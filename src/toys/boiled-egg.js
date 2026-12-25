import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Boiled egg',
  cat: 'Food',
  sq: '#ffe9c9',
  sw: ['#fffaf0', '#ff9d10'],
  yaw: 0,
  pitch: 0.16,
  note: 'A soft boiled egg, shell and all. Tap it with the spoon, peel off the bits, and the jammy yolk is waiting.',
  k: 20,
  c: 8,
  depth: 0.38,
  pull: 0.42,
  tug: 0.72,
  rough: 0.24,
  cc: 1,
  pop: 1.3,
  infl: 0.9,
  wet: true,
  snd: 'mochi',
  glb: 'models/boiled_egg.glb',
  skin: {
    k: 'eggshell',
    layers: ['#fff6ea', '#e8b48a'],
    hull: (x, y, z) => {
      let r = 0.9;
      for (let k = 0; k < 12; k++) {
        const h = y * r;
        const w = 0.767 - 0.085 * h - 0.034 * h * h; // half its width at this height
        r = 0.5 * r + 0.5 / Math.sqrt((x * x + z * z) / (w * w) + y * y);
      }
      return r * 1.025;
    },
  },
  shape: () => star(sellip(0.66, 0.8, 0.66, 2)),
  color: () => '#fffaf0',
};
