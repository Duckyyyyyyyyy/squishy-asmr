import * as T from './three.js';

// small helpers used everywhere
const C = (h) => new T.Color(h).convertSRGBToLinear();
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const rndc = (a, b) => a + Math.random() * (b - a);
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// a colour to work in, so hot loops do not make new ones
const tmpC = new T.Color();
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export { C, clamp, hash, rnd, rndc, smooth, tmpC, ease };
