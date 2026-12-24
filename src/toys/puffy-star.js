import { star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Puffy star',
  cat: 'New',
  sq: '#fff4c2',
  sw: ['#ffcf3a', '#ffb000'],
  yaw: 0,
  pitch: 0.75,
  note: 'A puffy slow-rise star. Soft foam that crackles under your fingers and sighs back up.',
  k: 5,
  c: 18,
  depth: 0.36,
  rough: 0.38,
  cc: 0.45,
  pop: 1.3,
  infl: 0.7,
  snd: 'star',
  shape: () =>
    star((d) => {
      const h = Math.hypot(d.x, d.z),
        a = Math.atan2(d.z, d.x) + Math.PI / 2,
        R = 0.5 + 0.36 * Math.pow(0.5 + 0.5 * Math.cos(5 * a), 1.6),
        T = 0.34;
      return 1 / Math.sqrt((h / R) ** 2 + (d.y / T) ** 2);
    }, 30),
  color: (p, n) => (n.y > 0.6 ? '#ffd447' : '#ffc21f'),
};
