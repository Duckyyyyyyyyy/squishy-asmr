import { star } from '../shapes/geometry.js';

// a blind bag: the ball itself is only wrapping; game/bag.js decides what is inside
/** @type {Toy} */
export default {
  name: 'Blind bag',
  cat: 'Fun',
  hidden: true,
  mystery: true,
  sq: '#e9ddff',
  sw: ['#ffb3cb', '#a9dcff'],
  yaw: 0.2,
  pitch: 0.12,
  note: 'Something squishy is sealed inside. Crack the shell to find out what.',
  k: 70,
  c: 7,
  depth: 0.3,
  pull: 0.35,
  pop: 1.6,
  infl: 0.6,
  rough: 0.6,
  cc: 0.1,
  grain: 0.02,
  smoothSwell: true,
  snd: 'star',
  skin: { k: 'wax', a: 1, glitter: 0.7, layers: ['#ffb3cb', '#fff0dc', '#a9dcff'] },
  // a capsule-toy egg with a soft ridge round the middle
  shape: () => star((d) => 0.8 * (1 + 0.035 * Math.exp(-((d.y / 0.07) ** 2))) * (1 + 0.05 * d.y * d.y), 34),
  color: (p) => (Math.sin(p.y * 22) > 0 ? '#ffe9f1' : '#ffffff'),
};
