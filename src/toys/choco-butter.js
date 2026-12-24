import { RT, butterColor, topBlock, topSpots } from './parts/toppings.js';

/** @type {Toy} */
export default {
  name: 'Choco butter',
  cat: 'Toppings',
  sq: '#f6e2c0',
  sw: ['#fde89c', '#5b3214'],
  yaw: -0.4,
  pitch: 0.45,
  note: 'Butter foam with snapped pieces of a chocolate bar stuck in, broken chunks and curled shavings on top.',
  k: 6,
  c: 18,
  depth: 0.34,
  rough: 0.55,
  cc: 0.15,
  pop: 1.3,
  infl: 0.7,
  snd: 'butter',
  shape: topBlock,
  color: butterColor,
  decor: (sq) => {
    const at = topSpots(sq, 14, 0.62, 0.4);
    for (let k = 0; k < 3; k++) RT(sq, at[k], 'bar', { spin: k * 1.1 + 0.3, k: 1.55 });
    for (let k = 3; k < 8; k++) RT(sq, at[k], 'chunk', { k: 1.4 });
    for (let k = 8; k < 14; k++) RT(sq, at[k], 'curl', { k: 1.5, off: -0.004 });
  },
};
