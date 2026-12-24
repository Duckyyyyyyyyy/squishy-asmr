import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cat paw',
  cat: 'Animals',
  sq: '#e7d8ff',
  sw: ['#fff4ea', '#ff9fb6'],
  yaw: 0.2,
  pitch: 0.05,
  note: 'A chubby calico paw with short soft fur and squishy pink toe beans. Tacky and stretchy, with a soft sticky squish.',
  k: 28,
  c: 6,
  depth: 0.32,
  pull: 0.46,
  tug: 0.72,
  rough: 0.42,
  cc: 1,
  pop: 1.3,
  infl: 0.9,
  wet: true,
  snd: 'paw',
  glb: 'models/cat_paw.glb',
  wide: 1.55,
  shape: () => {
    const g = star(sellip(0.82, 0.46, 0.82, 2.4));
    const p = g.attributes.position.array;
    for (let i = 1; i < p.length; i += 3) if (p[i] < 0) p[i] *= 0.55;
    return g;
  },
  color: () => '#fff4ea',
};
