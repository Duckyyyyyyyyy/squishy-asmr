import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Mandarin',
  cat: 'Food',
  sq: '#ffd9a8',
  sw: ['#ff9a1f', '#fff3dc'],
  yaw: 0,
  pitch: 0.28,
  note: 'A round mandarin with its peel still on. Crack the peel, strip it off in big pieces, then squeeze the soft segments inside.',
  k: 14,
  c: 9,
  depth: 0.36,
  pull: 0.4,
  tug: 0.72,
  rough: 0.3,
  cc: 0.9,
  pop: 1.4,
  infl: 0.8,
  wet: true,
  snd: 'mochi',
  glb: 'models/mandarin.glb',
  wide: 1.7,
  skin: {
    k: 'peel',
    layers: ['#fff1d6', '#ff7f08'],
    cap: { c: '#5f8f2e', r: 0.09 },
    // a squat ball with a dimple at the top
    hull: (x, y, z) =>
      1.03 / Math.sqrt((x * x + z * z) * 0.62 + y * y) - (y > 0 ? 0.1 : 0.05) * Math.exp(-(x * x + z * z) / 0.05),
  },
  shape: () => star(sellip(0.8, 0.66, 0.8, 2)),
  color: () => '#ff9a1f',
};
