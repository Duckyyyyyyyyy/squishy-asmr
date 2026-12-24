import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Tulip field',
  cat: 'Toppings',
  sq: '#e2f1d4',
  sw: ['#5ca63e', '#f78fb5'],
  yaw: 0.3,
  pitch: 0.3,
  note: 'A butter bar with a field of tulips growing on top. The grass rustles when you touch it, and petals blow away when you squeeze.',
  k: 6,
  c: 18,
  depth: 0.24,
  reach: 0.66,
  pull: 0.4,
  rough: 0.55,
  cc: 1,
  pop: 1.3,
  infl: 0.7,
  wet: true,
  snd: 'tulip',
  field: -0.04,
  glb: 'models/tulip_field.glb',
  wide: 2.25,
  shape: () =>
    star(
      planes(
        [
          [1, 0, 0, 0.8],
          [-1, 0, 0, 0.8],
          [0, 1, 0, 0.21],
          [0, -1, 0, 0.21],
          [0, 0, 1, 0.24],
          [0, 0, -1, 0.24],
        ],
        9,
      ),
    ),
  color: () => '#5ca63e',
};
