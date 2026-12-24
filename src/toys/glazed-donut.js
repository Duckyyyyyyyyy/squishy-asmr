import * as T from '../lib/three.js';
import { merge } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Glazed donut',
  cat: 'Food',
  sq: '#ffc2d6',
  sw: ['#f78fb8', '#e2ac6c'],
  yaw: 0,
  pitch: 0.72,
  note: 'A pillowy donut under thick strawberry glaze, with white icing and sprinkles. Airy puffs, and a sticky click when you let go.',
  k: 13,
  c: 20,
  depth: 0.32,
  pull: 0.46,
  tug: 0.72,
  rough: 0.45,
  cc: 1,
  pop: 1.2,
  infl: 0.6,
  wet: true,
  snd: 'donut',
  glb: 'models/glazed_donut.glb',
  wide: 1.95,
  shape: () => {
    const g = new T.TorusGeometry(0.62, 0.33, 48, 96);
    g.rotateX(Math.PI / 2);
    g.scale(1, 0.82, 1);
    return merge(g);
  },
  color: () => '#f78fb8',
};
