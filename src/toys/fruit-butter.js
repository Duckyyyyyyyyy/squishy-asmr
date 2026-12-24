import { RT, butterColor, topBlock, topSpots } from './parts/toppings.js';

/** @type {Toy} */
export default {
  name: 'Fruit butter',
  cat: 'Toppings',
  sq: '#fff1c2',
  sw: ['#fde89c', '#ff4d5e'],
  yaw: 0.35,
  pitch: 0.45,
  note: 'A slow-rise butter block with a whole strawberry, a halved one, a kiwi slice, an orange slice and blueberries pressed in.',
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
    const at = topSpots(sq, 9, 0.62, 0.4);
    RT(sq, at[0], 'strawberry', { k: 1.55 });
    RT(sq, at[3], 'halfBerry', { k: 1.5, spin: 2.2 });
    RT(sq, at[1], 'kiwi', { spin: 0.4, k: 1.5 });
    RT(sq, at[2], 'orange', { spin: 0.55, k: 1.5 });
    for (let k = 4; k < 9; k++) RT(sq, at[k], 'blueberry', { k: 1.35 });
  },
};
