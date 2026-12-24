import { CATFTEX, CATFUV, catColor, catDecor, catFaceW, catFurW, catPost, catShape } from './parts/drawn-cat.js';

/** @type {Toy} */
export default {
  name: 'Calico cat',
  cat: 'Animals',
  sq: '#dde7f6',
  sw: ['#d68434', '#16120f'],
  yaw: -1.3,
  pitch: 0.2,
  note: 'Made from photos of a real calico: her own face and eyes, short soft fur, a blue collar and a pink bell. She purrs loudly while you play with her.',
  k: 60,
  c: 4,
  depth: 0.26,
  rough: 0.92,
  cc: 0,
  pop: 1.5,
  infl: 0.9,
  snd: 'cat',
  grain: 0.04,
  scan: {
    bin: 'models/calico-cat.json',
    tex: 'models/calico-cat.jpg',
    yaw: 0,
    pitch: 0.32,
    note: 'Your own cat, curled up asleep in her bed, straight from your 3D scan. She purrs loudly while you play with her.',
  },
  fur: { n: 20, len: 0.042, den: 230, comb: '-0.45,-0.55,0.0', w: (p, n) => catFurW(p, n) },
  face: { src: () => CATFTEX, uv: () => CATFUV, w: (p, n) => catFaceW(p, n) },
  shape: () => catShape(),
  post: (g) => catPost(g),
  color: (p, n) => catColor(p, n),
  decor: (sq) => catDecor(sq),
};
