import { rnd } from '../lib/util.js';
import { deco } from '../render/deco.js';
import { sellip, star } from '../shapes/geometry.js';
import { starGeo } from './parts/toppings.js';

/** @type {Toy} */
export default {
  name: 'Star jelly ball',
  cat: 'New',
  sq: '#ffe2b8',
  sw: ['#ffa31a', '#fff3c9'],
  yaw: 0,
  pitch: 0.2,
  opacity: 0.62,
  note: 'A clear jelly ball filled with gel and gold stars. Wet, gushy squelches with a sticky crackle.',
  k: 45,
  c: 4,
  depth: 0.36,
  rough: 0.08,
  cc: 1,
  pop: 1.4,
  infl: 1,
  snd: 'taba',
  shape: () => star(sellip(0.74, 0.68, 0.74, 2)),
  color: () => '#ffa31a',
  decor: (sq) => {
    const geo = starGeo(),
      cols = ['#ffd84a', '#fff3c9', '#ffb347'];
    for (let k = 0; k < 26; k++)
      deco(sq, geo, cols[k % 3], null, {
        vi: Math.floor(Math.random() * sq.N),
        orient: true,
        off: -rnd(0.08, 0.3),
        spin: rnd(0, 6.3),
        s: [0.07, 0.07, 0.07],
        r: 0.3,
        cc: 1,
      });
  },
};
