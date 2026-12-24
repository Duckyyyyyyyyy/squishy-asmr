import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Beach butter',
  cat: 'Toppings',
  sq: '#ffe6c4',
  sw: ['#5fd0dc', '#f3d9a4'],
  yaw: 0.25,
  pitch: 0.18,
  note: 'A clear butter bar with a real little sea inside. Touch it and the waves rush from end to end, while a duck in sunglasses sunbathes on the sand.',
  k: 42,
  c: 5.5,
  depth: 0.22,
  reach: 0.66,
  pull: 0.5,
  tug: 1.25,
  taffy: 0.4,
  rough: 0.55,
  cc: 0.12,
  pop: 1.5,
  infl: 0.7,
  snd: 'sea',
  glb: 'models/beach_butter.glb',
  wide: 2.15,
  sea: {
    min: [-0.095, 0.005, -0.025],
    max: [0.095, 0.0475, 0.025],
    r: 0.007,
    level: 0.03,
    foam: '#ffffff',
    shallow: '#2fcbd3',
    mid: '#0fa3cf',
    deep: '#0a5aa6',
  },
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
  color: (p, n) => (n.y > 0.5 ? '#f3d9a4' : '#8fdfe6'),
};
