import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Black cat',
  cat: 'Animals',
  sq: '#d9e6ee',
  sw: ['#17161a', '#7fc4dc'],
  yaw: 0.34,
  pitch: 0.02,
  note: 'A black Scottish Fold with folded ears, big amber eyes, soft fur and a blue bell collar. Purrs loudly while you play.',
  k: 52,
  c: 5,
  depth: 0.36,
  reach: 0.68,
  pull: 0.5,
  rough: 0.9,
  cc: 0,
  pop: 1.5,
  infl: 0.5,
  snd: 'cat',
  grain: 0,
  scan: {
    bin: 'models/black-cat.json',
    tex: 'models/black-cat.jpg',
    nm: 'models/black-cat-nm.jpg',
    rm: 'models/black-cat-rm.jpg',
    coat: { n: 14, len: 0.034, den: 300, comb: '0.0,-0.5,0.0' },
  },
  shape: () => star(sellip(0.45, 0.86, 0.45, 2.4)),
  color: (p) => '#201e22',
};
