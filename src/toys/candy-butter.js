import { butterColor, stick, topBlock, topSpots } from './parts/toppings.js';

/** @type {Toy} */
export default {
  name: 'Candy butter',
  cat: 'Toppings',
  sq: '#ffe3ef',
  sw: ['#fde89c', '#ff7eb6'],
  yaw: 0.2,
  pitch: 0.45,
  note: 'Butter foam with a lollipop, wrapped candies and sprinkles stuck in.',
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
    const at = topSpots(sq, 8, 0.62, 0.4);
    stick(sq, at[0], 'stick', '#ffffff', { spin: 0 });
    stick(sq, at[0], 'lolly', '#ff4f81', { spin: 0, cc: 1, r: 0.2 });
    stick(sq, at[0], 'swirl', '#ffe0ec', { spin: 0, cc: 1, r: 0.2 });
    const cc = ['#ff7eb6', '#7cc4ff', '#ffd34d', '#8fe39a'];
    for (let k = 1; k < 5; k++) stick(sq, at[k], 'candy', cc[k - 1], { cc: 1, r: 0.2 });
    const cols = ['#ffffff', '#7cc7ff', '#ffd34d', '#8fe39a', '#c49bff', '#ff7eb6'],
      ids = [];
    for (let i = 0; i < sq.N; i++) if (sq.rn[i * 3 + 1] > 0.85) ids.push(i);
    for (let k = 0; k < 36; k++)
      stick(sq, ids[Math.floor(Math.random() * ids.length)], 'sprink', cols[k % 6], { r: 0.4, k: 1.2 });
  },
};
