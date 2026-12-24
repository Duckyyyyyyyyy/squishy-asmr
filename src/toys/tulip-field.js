import { topBlock } from './parts/toppings.js';
import { fieldColor, tulipField } from './parts/tulips.js';

/** @type {Toy} */
export default {
  name: 'Tulip field',
  cat: 'Toppings',
  sq: '#e2f1d4',
  sw: ['#5ca63e', '#f78fb5'],
  yaw: 0.35,
  pitch: 0.5,
  note: 'Butter foam with a patch of grass and a field of tulips on top. The grass rustles when you touch it, and petals blow away when you squeeze.',
  k: 6,
  c: 18,
  depth: 0.34,
  rough: 0.55,
  cc: 0.15,
  pop: 1.3,
  infl: 0.7,
  snd: 'tulip',
  field: 1,
  shape: topBlock,
  color: (p, n) => fieldColor(p, n),
  decor: (sq) => tulipField(sq),
};
