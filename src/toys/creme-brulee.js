import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Crème brûlée',
  cat: 'Food',
  sq: '#ffe3b0',
  sw: ['#ffd76a', '#c8741a'],
  yaw: 0,
  pitch: 0.62,
  note: 'Baked custard under a sheet of burnt sugar. Knock on it with the spoon until it cracks, and see who is smiling underneath.',
  k: 7,
  c: 8,
  depth: 0.36,
  pull: 0.42,
  tug: 0.72,
  rough: 0.3,
  cc: 1,
  pop: 1.4,
  infl: 0.7,
  wet: true,
  snd: 'custard',
  glb: 'models/creme_brulee.glb',
  wide: 1.62,
  skin: {
    k: 'caramel',
    layers: ['#ffd987', '#f2ab3e', '#d07a18', '#b9600e'],
    a: 0.9,
    burnt: '#6b2c08',
    wide: 88.0,
    // lower where it meets the cup and the berries, higher over the smile
    on: (r, h, z) => r < 41 && h > 30 && h < (r > 37 || z < -12 ? 32.2 : 33.8),
  },
  shape: () => star(sellip(0.85, 0.42, 0.85, 4)),
  color: () => '#ffd76a',
};
