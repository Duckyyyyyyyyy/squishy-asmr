import { planes, star } from '../shapes/geometry.js';

/** @type {Toy} */
export default {
  name: 'Milk toast',
  cat: 'Food',
  sq: '#f7dfb0',
  sw: ['#f7e6bf', '#c27a32'],
  yaw: -0.3,
  pitch: 0.12,
  note: 'A thick slice of milk bread, with butter melting into golden honey. The slowest rise here, with a dry, airy hiss.',
  k: 3.5,
  c: 20,
  depth: 0.34,
  pull: 0.46,
  tug: 0.72,
  rough: 0.85,
  cc: 1,
  pop: 1.4,
  infl: 0.6,
  wet: true,
  snd: 'toast',
  glb: 'models/milk_toast.glb',
  wide: 1.72,
  shape: () =>
    star(
      planes(
        [
          [0, -1, 0, 0.68],
          [-1, 0, 0, 0.7],
          [1, 0, 0, 0.7],
          [-0.62, 0.78, 0, 0.82],
          [0.62, 0.78, 0, 0.82],
          [0, 1, 0, 0.78],
          [0, 0, 1, 0.24],
          [0, 0, -1, 0.24],
        ],
        6,
      ),
    ),
  color: () => '#f7e6bf',
};
