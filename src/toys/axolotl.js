import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Axolotl',
  cat: 'Characters',
  sq: '#ffd9e3',
  sw: ['#ff9fb8', '#e52f63'],
  yaw: -0.18,
  pitch: 0.16,
  note: 'A pink axolotl with feathery gills and a strawberry for a hat. Always smiling, and very soft.',
  k: 14,
  c: 8,
  depth: 0.4,
  pull: 0.5,
  tug: 0.72,
  rough: 0.25,
  cc: 1,
  pop: 1.4,
  infl: 0.9,
  wet: true,
  snd: 'mochi',
  glb: 'models/axolotl.glb',
  wide: 2.0,
  wisps: 'hearts',
  shape: () => star(sellip(0.95, 0.62, 0.7, 2)),
  color: () => '#ff9fb8',
};
