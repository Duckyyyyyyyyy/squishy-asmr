import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Onsen butter',
  cat: 'Toppings',
  sq: '#b4e0dc',
  sw: ['#6fd0cc', '#b57c48'],
  yaw: 0.3,
  pitch: 0.22,
  note: 'Three capybaras soak in a steaming hot spring on a bar of butter, with yuzu on their heads and a stone lantern to see by.',
  k: 7,
  c: 16,
  depth: 0.24,
  reach: 0.66,
  pull: 0.4,
  rough: 0.5,
  cc: 1,
  wet: true,
  pop: 1.3,
  infl: 0.5,
  wisps: 'steam',
  snd: 'butter',
  glb: 'models/onsen_butter.glb',
  wide: 2.3,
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
  color: () => '#ffda74',
};
