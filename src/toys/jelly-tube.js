import { rnd } from '../lib/util.js';
import { deco } from '../render/deco.js';
import { sellip, star } from '../shapes/geometry.js';
import { starGeo } from './parts/toppings.js';

/** @type {Toy} */
export default {
  name: 'Jelly tube',
  cat: 'New',
  sq: '#fff3b0',
  sw: ['#ffd400', '#fff8d6'],
  yaw: -0.35,
  pitch: 0.2,
  opacity: 0.66,
  note: 'A squeezy gel tube with stars floating inside. Thick, glossy squelches and tacky clicks.',
  k: 35,
  c: 6,
  depth: 0.3,
  rough: 0.08,
  cc: 1,
  pop: 1.5,
  infl: 0.9,
  snd: 'tube',
  shape: () => star(sellip(0.34, 0.86, 0.25, 5), 24),
  color: (p) => (Math.abs(p.y) > 0.72 ? '#fff6c2' : '#ffd400'),
  decor: (sq) => {
    const geo = starGeo(),
      cols = ['#ffffff', '#fff3a8', '#ffe066'];
    for (let k = 0; k < 16; k++) {
      let vi;
      do {
        vi = Math.floor(Math.random() * sq.N);
      } while (Math.abs(sq.rest[vi * 3 + 1]) > 0.62);
      deco(sq, geo, cols[k % 3], null, {
        vi,
        orient: true,
        off: -rnd(0.05, 0.16),
        spin: rnd(0, 6.3),
        s: [0.06, 0.06, 0.06],
        r: 0.3,
        cc: 1,
      });
    }
  },
};
