import { sellip, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Cookie ball',
  cat: 'New',
  sq: '#fbf3c4',
  sw: ['#f6eaa0', '#5a3b22'],
  yaw: -0.15,
  pitch: 0.2,
  note: 'A glossy cookies-and-cream ball, packed with crumbs and stuffed with little sandwich cookies. Squishy and tacky, with little crackles.',
  k: 20,
  c: 7,
  depth: 0.32,
  pull: 0.46,
  tug: 0.72,
  rough: 0.28,
  cc: 1,
  pop: 1.3,
  infl: 0.9,
  wet: true,
  snd: 'cookie',
  glb: 'models/cookie_ball.glb',
  wide: 1.6,
  shape: () => star(sellip(0.72, 0.7, 0.72, 2)),
  color: () => '#f6eaa0',
};
