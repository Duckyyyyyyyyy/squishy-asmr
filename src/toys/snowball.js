import { star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Snowball',
  cat: 'Fun',
  sq: '#cfe2ff',
  sw: ['#f6f9ff', '#9fc2ff'],
  yaw: -0.25,
  pitch: 0.2,
  note: 'A snowball shaped into a little snow bunny, with leaf ears and berry eyes. It crunches like fresh snow and keeps the dents you make.',
  k: 1.2,
  c: 18,
  depth: 0.4,
  pull: 0.46,
  tug: 0.72,
  rough: 0.95,
  cc: 1,
  pop: 1.1,
  infl: 0.5,
  wet: true,
  snd: 'snow',
  glb: 'models/snowball.glb',
  wide: 1.8,
  shape: () => star((d) => 0.72 + 0.025 * Math.sin(d.x * 9 + d.y * 4) * Math.sin(d.z * 8) + 0.015 * Math.sin(d.y * 15)),
  color: () => '#f6f9ff',
};
