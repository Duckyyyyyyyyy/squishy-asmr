import { hash } from '../lib/util.js';
import { star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Snowball',
  cat: 'Fun',
  sq: '#cfe2ff',
  sw: ['#f6f9ff', '#9fc2ff'],
  yaw: 0,
  pitch: 0.15,
  note: 'Filled with flour. It crunches like fresh snow and keeps the dents you make.',
  k: 1.2,
  c: 18,
  depth: 0.4,
  rough: 0.95,
  cc: 0.02,
  pop: 1.1,
  infl: 0.5,
  snd: 'snow',
  shape: () => star((d) => 0.72 + 0.025 * Math.sin(d.x * 9 + d.y * 4) * Math.sin(d.z * 8) + 0.015 * Math.sin(d.y * 15)),
  color: (p) => (hash(p.x * 3, p.y * 3, p.z * 3) > 0.8 ? '#dce9ff' : '#f6f9ff'),
  grain: 0.05,
};
