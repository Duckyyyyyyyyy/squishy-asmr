// Squishies people make themselves. One is a short code (shape, colours, pattern and so on, then a name), so it fits in
// a link; this file turns a code into a toy.
import * as T from '../lib/three.js';
import { hash } from '../lib/util.js';
import { deco } from '../render/deco.js';
import { blobs, sellip, star } from '../shapes/geometry.js';

const ball = (x, y, z, r) => [
  [x, y, z],
  [r, r, r],
];
const flat = (r2d, thick) => (d) => {
  const h = Math.hypot(d.x, d.y);
  const R = r2d(Math.atan2(d.y, d.x));
  return ((h / R) ** 2.6 + Math.abs(d.z / thick) ** 2.6) ** (-1 / 2.6);
};
// the outline of a heart, looked up by angle from a point a little above its middle
const HEART = Array.from({ length: 256 }, (_, k) => {
  const a = (k / 256) * Math.PI * 2;
  for (let r = 1.6; r > 0; r -= 0.004) {
    const x = r * Math.cos(a);
    const y = r * Math.sin(a) + 0.12;
    if ((x * x + y * y - 1) ** 3 - x * x * y ** 3 < 0) return r * 0.74;
  }
  return 0.1;
});
const heart = (a) => {
  const t = ((((a / (Math.PI * 2)) % 1) + 1) % 1) * 256;
  const k = Math.floor(t);
  return HEART[k % 256] + (HEART[(k + 1) % 256] - HEART[k % 256]) * (t - k);
};
/** name, form, and where the face goes (height and depth) @type {[string, () => (d: any) => number, number[]][]} */
export const SHAPES = [
  ['Ball', () => sellip(0.8, 0.76, 0.8, 2.1), [0.02, 0.77]],
  [
    'Bear',
    () =>
      blobs(
        [
          ball(0, -0.05, 0, 0.72),
          ball(-0.5, 0.55, 0, 0.26),
          ball(0.5, 0.55, 0, 0.26),
          [
            [0, -0.18, 0.55],
            [0.26, 0.2, 0.24],
          ],
        ],
        9,
      ),
    [0.06, 0.7],
  ],
  [
    'Cat',
    () =>
      blobs(
        [
          [
            [0, -0.06, 0],
            [0.8, 0.68, 0.68],
          ],
          [
            [-0.5, 0.52, 0],
            [0.2, 0.36, 0.15],
          ],
          [
            [0.5, 0.52, 0],
            [0.2, 0.36, 0.15],
          ],
        ],
        9,
      ),
    [0.02, 0.66],
  ],
  [
    'Bunny',
    () =>
      blobs(
        [
          [
            [0, -0.22, 0],
            [0.7, 0.62, 0.62],
          ],
          [
            [-0.26, 0.62, 0],
            [0.17, 0.5, 0.14],
          ],
          [
            [0.26, 0.62, 0],
            [0.17, 0.5, 0.14],
          ],
        ],
        9,
      ),
    [-0.14, 0.6],
  ],
  ['Heart', () => flat(heart, 0.4), [0.06, 0.38]],
  ['Star', () => flat((a) => 0.47 + 0.45 * (0.5 + 0.5 * Math.cos(5 * (a - Math.PI / 2))) ** 1.25, 0.38), [0, 0.35]],
  [
    'Cloud',
    () =>
      blobs(
        [
          ball(0, -0.05, 0, 0.55),
          ball(-0.55, -0.16, 0, 0.36),
          ball(0.55, -0.16, 0, 0.36),
          ball(-0.25, 0.26, 0, 0.38),
          ball(0.32, 0.2, 0, 0.36),
        ],
        10,
      ),
    [-0.04, 0.55],
  ],
  ['Cube', () => sellip(0.64, 0.64, 0.64, 7), [0.04, 0.64]],
  ['Egg', () => (d) => 1 / Math.hypot(Math.hypot(d.x, d.z) / (0.64 - 0.13 * d.y), d.y / 0.82), [0.02, 0.66]],
  [
    'Mushroom',
    () =>
      blobs(
        [
          [
            [0, 0.26, 0],
            [0.82, 0.5, 0.82],
          ],
          [
            [0, -0.42, 0],
            [0.4, 0.46, 0.4],
          ],
        ],
        10,
      ),
    [-0.34, 0.42],
  ],
];
export const COLOURS = [
  '#ff9fbe',
  '#ff6f7d',
  '#ffb27a',
  '#ffdf75',
  '#b9e58c',
  '#79d9b4',
  '#86d3ff',
  '#7d9bff',
  '#bd9bff',
  '#f3a0ea',
  '#fff4e4',
  '#8b5a3c',
  '#4a3a48',
];
export const PATTERNS = ['Plain', 'Fade', 'Dots', 'Stripes', 'Marble', 'Dipped'];
export const FACES = ['None', 'Happy', 'Sleepy', 'Wow', 'Cool'];
export const TOPS = ['None', 'Sprinkles', 'Stars', 'Hearts', 'Bow', 'Crown'];
/** @type {[string, any][]} */
export const FEELS = [
  ['Slow foam', { k: 14, c: 7, depth: 0.42, snd: 'butter', rough: 0.72, cc: 0.05 }],
  ['Mochi', { k: 60, c: 6, depth: 0.4, snd: 'mochi', rough: 0.55, cc: 0.15 }],
  ['Jelly', { k: 150, c: 4.5, depth: 0.36, snd: 'taba', rough: 0.12, cc: 1 }],
  ['Clay', { k: 9, c: 9, depth: 0.34, snd: 'snow', rough: 0.9, cc: 0 }],
];
const LIMITS = [SHAPES.length, COLOURS.length, COLOURS.length, PATTERNS.length, FACES.length, TOPS.length, FEELS.length];
const DIGIT = '0123456789abcdefghijklmnopqrstuvwxyz';

/** @param {number[]} picks @param {string} name */
export const toCode = (picks, name) => picks.map((p) => DIGIT[p]).join('') + '~' + encodeURIComponent(cleanName(name));
export const cleanName = (s) =>
  String(s || '')
    .replace(/[<>&"'`\\\u0000-\u001f]/g, '')
    .trim()
    .slice(0, 18) || 'My squishy';
/** null if it is not a proper code @param {string} code */
export function fromCode(code) {
  const m = /^([0-9a-z]{7})~(.{0,160})$/.exec(code || '');
  if (!m) return null;
  const picks = [...m[1]].map((c) => DIGIT.indexOf(c));
  if (picks.some((p, i) => p >= LIMITS[i])) return null;
  let name = '';
  try {
    name = decodeURIComponent(m[2]);
  } catch {}
  return { picks, name: cleanName(name) };
}

const mixed = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
/** @param {number[]} picks */
function paint(picks) {
  const [, one, two, pattern] = picks;
  const [a, b] = [COLOURS[one], COLOURS[two]];
  const wave = (p) => Math.sin(p.x * 5 + 2 * Math.sin(p.y * 4 + p.z * 3)) + Math.sin(p.y * 6 + 2 * Math.sin(p.z * 4 - p.x * 2));
  // dots sit on a lattice that is nudged about, so they look scattered
  const dot = (p) => {
    const s = 0.34;
    let near = 9;
    const [i, j, k] = [Math.floor(p.x / s), Math.floor(p.y / s), Math.floor(p.z / s)];
    for (let u = -1; u < 2; u++)
      for (let v = -1; v < 2; v++)
        for (let w = -1; w < 2; w++) {
          const [x, y, z] = [i + u, j + v, k + w];
          near = Math.min(
            near,
            Math.hypot(
              p.x - (x + 0.25 + 0.5 * hash(x, y, z)) * s,
              p.y - (y + 0.25 + 0.5 * hash(y, z, x)) * s,
              p.z - (z + 0.25 + 0.5 * hash(z, x, y)) * s,
            ),
          );
        }
    return near;
  };
  const soft = (x) => Math.min(1, Math.max(0, x));
  return [
    () => a,
    (p) => mixed(a, b, soft(0.5 - p.y * 0.75)),
    (p) => mixed(b, a, soft((dot(p) - 0.085) * 40)),
    (p) => mixed(a, b, soft(0.5 + 6 * Math.sin((p.x * 0.5 + p.y) * 13))),
    (p) => mixed(a, b, soft(0.5 + wave(p) * 1.1)),
    (p) =>
      mixed(
        b,
        a,
        soft((0.1 + 0.07 * Math.sin(Math.atan2(p.z, p.x) * 6) + 0.03 * Math.sin(Math.atan2(p.z, p.x) * 11) - p.y) * 30),
      ),
  ][pattern];
}

const DARK = '#3a2430';
const shiny = (c) => ({ r: 0.15, cc: 1, col: c });
/** @param {any} sq @param {number} kind @param {number[]} front */
function face(sq, kind, front) {
  const [y, z] = front;
  const at = (x, up) => [x, y + up, z];
  const eye = (x, up, r, squash = 1) => {
    deco(sq, new T.SphereGeometry(r, 18, 14), DARK, at(x, up), { ...shiny(DARK), s: [1, squash, 0.55], off: 0.004 });
    deco(sq, new T.SphereGeometry(r * 0.32, 10, 8), '#ffffff', at(x + r * 0.35, up + r * 0.4), { r: 0.1, off: r * 0.5 });
  };
  const arc = (x, up, r, turn, wide = Math.PI) => {
    const g = new T.TorusGeometry(r, r * 0.2, 8, 20, wide);
    g.rotateZ(turn);
    deco(sq, g, DARK, at(x, up), { r: 0.3, off: 0.006 });
  };
  const cheek = (x) =>
    deco(sq, new T.SphereGeometry(0.075, 14, 10), '#ff8fa8', at(x, -0.1), { r: 0.8, cc: 0, s: [1, 0.6, 0.18], off: 0 });
  if (kind === 1) [-0.24, 0.24].forEach((x) => eye(x, 0.04, 0.07, 1.15));
  if (kind === 2) [-0.24, 0.24].forEach((x) => arc(x, 0.05, 0.075, Math.PI));
  if (kind === 3) [-0.24, 0.24].forEach((x) => eye(x, 0.06, 0.085));
  if (kind === 4) {
    [-0.24, 0.24].forEach((x) =>
      deco(sq, new T.SphereGeometry(0.15, 20, 14), '#1c1a24', at(x, 0.05), { ...shiny(DARK), s: [1.15, 0.72, 0.3], off: 0.012 }),
    );
    deco(sq, new T.BoxGeometry(0.22, 0.03, 0.03), '#1c1a24', at(0, 0.08), { r: 0.2, off: 0.03 });
  }
  if (kind === 3)
    deco(sq, new T.SphereGeometry(0.05, 14, 10), '#8a2f45', at(0, -0.13), { r: 0.3, s: [0.9, 1.2, 0.4], off: 0.004 });
  else arc(0, -0.07, 0.055, Math.PI);
  if (kind !== 4) [-0.4, 0.4].forEach(cheek);
}
function top(sq, kind, two) {
  const { rest, rn } = sq;
  const up = [];
  for (let i = 0; i < sq.N; i++) if (rn[i * 3 + 1] > 0.45) up.push(i);
  if (!up.length) return;
  const pick = (k) => up[Math.floor(hash(k, 3, 7) * up.length)];
  const high = up.reduce((a, b) =>
    rest[b * 3 + 1] - Math.abs(rest[b * 3]) * 2 - Math.abs(rest[b * 3 + 2]) * 2 >
    rest[a * 3 + 1] - Math.abs(rest[a * 3]) * 2 - Math.abs(rest[a * 3 + 2]) * 2
      ? b
      : a,
  );
  if (kind === 1) {
    const g = new T.CapsuleGeometry(0.018, 0.07, 4, 8).rotateZ(Math.PI / 2);
    for (let k = 0; k < 46; k++)
      deco(sq, g, ['#ff6f91', '#ffd45e', '#7cd6ff', '#9ee37d', '#c79bff', '#ffffff'][k % 6], [0, 0, 0], {
        vi: pick(k),
        off: 0.01,
        orient: true,
        spin: hash(k, 1, 2) * 6,
      });
  }
  if (kind === 2 || kind === 3) {
    const s = new T.Shape();
    if (kind === 2)
      for (let k = 0; k <= 10; k++)
        s[k ? 'lineTo' : 'moveTo'](
          Math.sin((k * Math.PI) / 5) * (k % 2 ? 0.032 : 0.07),
          Math.cos((k * Math.PI) / 5) * (k % 2 ? 0.032 : 0.07),
        );
    else {
      s.moveTo(0, -0.06);
      s.bezierCurveTo(-0.11, 0.02, -0.05, 0.09, 0, 0.035);
      s.bezierCurveTo(0.05, 0.09, 0.11, 0.02, 0, -0.06);
    }
    const g = new T.ExtrudeGeometry(s, {
      depth: 0.02,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      bevelSegments: 2,
      curveSegments: 8,
    }).rotateX(-Math.PI / 2);
    for (let k = 0; k < 22; k++)
      deco(sq, g, kind === 2 ? ['#ffd45e', '#fff1b8'][k % 2] : ['#ff5f86', '#ffb3c8'][k % 2], [0, 0, 0], {
        vi: pick(k + 50),
        off: 0.008,
        orient: true,
        spin: hash(k, 5, 2) * 6,
        r: 0.2,
        cc: 1,
      });
  }
  if (kind === 4) {
    const c = COLOURS[two] === '#fff4e4' ? '#ff6f91' : COLOURS[two];
    for (const s of [-1, 1]) {
      const g = new T.SphereGeometry(0.17, 20, 14).scale(1, 0.72, 0.42).translate(s * 0.19, 0.09, 0);
      g.rotateZ(s * 0.18);
      deco(sq, g, c, [0, 0, 0], { vi: high, r: 0.35 });
    }
    deco(sq, new T.SphereGeometry(0.085, 16, 12).translate(0, 0.08, 0.02), c, [0, 0, 0], { vi: high, r: 0.3 });
  }
  if (kind === 5) {
    const gold = new T.MeshPhysicalMaterial({
      color: new T.Color('#e9b03c').convertSRGBToLinear(),
      metalness: 0.85,
      roughness: 0.22,
    });
    const ring = new T.CylinderGeometry(0.24, 0.22, 0.13, 40, 1, true).translate(0, 0.07, 0);
    deco(sq, ring, '', [0, 0, 0], { vi: high, mat: Object.assign(gold, { side: T.DoubleSide }) });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      deco(sq, new T.ConeGeometry(0.075, 0.16, 12).translate(Math.sin(a) * 0.235, 0.2, Math.cos(a) * 0.235), '', [0, 0, 0], {
        vi: high,
        mat: gold,
      });
      deco(
        sq,
        new T.SphereGeometry(0.03, 12, 10).translate(Math.sin(a) * 0.235, 0.3, Math.cos(a) * 0.235),
        ['#ff5f86', '#7cd6ff'][k % 2],
        [0, 0, 0],
        { vi: high, r: 0.1, cc: 1 },
      );
    }
  }
}

/** @param {string} code @returns {Toy | null} */
export function madeToy(code) {
  const m = fromCode(code);
  if (!m) return null;
  const { picks, name } = m;
  const [, form, front] = SHAPES[picks[0]];
  const feel = FEELS[picks[6]][1];
  const light = mixed(COLOURS[picks[1]], '#ffffff', 0.62);
  return /** @type {Toy} */ ({
    name,
    cat: 'New',
    made: code,
    note: `Your own ${SHAPES[picks[0]][0].toLowerCase()}, made of ${FEELS[picks[6]][0].toLowerCase()}.`,
    sq: '#' + light.getHexString(),
    sw: [COLOURS[picks[1]], COLOURS[picks[2]]],
    yaw: 0,
    pitch: 0.12,
    pull: 0.5,
    tug: 0.7,
    pop: 1.4,
    infl: 1,
    grain: 0.02,
    smoothSwell: true,
    ...feel,
    shape: () => star(form(), 34),
    color: paint(picks),
    decor: (sq) => {
      if (picks[4]) face(sq, picks[4], front);
      if (picks[5]) top(sq, picks[5], picks[2]);
    },
  });
}
