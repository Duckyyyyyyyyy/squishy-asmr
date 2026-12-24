import * as T from '../../lib/three.js';
import { C } from '../../lib/util.js';
import { deco } from '../../render/deco.js';
import { mergeG } from './toppings.js';

/* the Squish keyboard: a 75% board after Ducky's reference picture.
   Black alphas and numbers with white legends, off-white modifiers, F5 to F8 and nav keys,
   warm grey Esc, spacebar, Enter and arrows, on a cream case. Legends come from one canvas atlas. */
// a cat paw print drawn on a canvas: one pad and four toes, centred at x,y, size r
function pawPrint(g, x, y, r) {
  g.beginPath();
  g.ellipse(x, y + r * 0.35, r * 0.62, r * 0.5, 0, 0, 7);
  g.fill();
  for (const [dx, dy, s] of [
    [-0.62, -0.15, 0.24],
    [0.62, -0.15, 0.24],
    [-0.24, -0.62, 0.26],
    [0.24, -0.62, 0.26],
  ]) {
    g.beginPath();
    g.ellipse(x + dx * r, y + dy * r, s * r, s * r * 1.2, dx * 0.5, 0, 7);
    g.fill();
  }
}
function kb75(sq, o = {}) {
  const u = 0.118,
    KC = o.kc || { a: ['#141416', '#f3f1ea'], m: ['#efede6', '#3a393b'], b: ['#a39886', '#2f2b26'] },
    paw = !!o.paw;
  const pawKey = (e) => paw && e.w === 1 && !/^[\u2190-\u2193]$/.test(e.l);
  const k = (l, w = 1, t = 'a') => ({ l, w, t }),
    gap = (w) => ({ w, gap: true }),
    F = (n) => k('F' + n, 1, n > 4 && n < 9 ? 'm' : 'a');
  const al = (str) => [...str].map((c) => k(c));
  const rows = [
    [
      k('Esc', 1, 'b'),
      gap(0.25),
      F(1),
      F(2),
      F(3),
      F(4),
      gap(0.25),
      F(5),
      F(6),
      F(7),
      F(8),
      gap(0.25),
      F(9),
      F(10),
      F(11),
      F(12),
      gap(0.5),
      k('Delete', 1, 'm'),
      k('Home', 1, 'm'),
    ],
    [
      k('~\n`'),
      k('!\n1'),
      k('@\n2'),
      k('#\n3'),
      k('$\n4'),
      k('%\n5'),
      k('^\n6'),
      k('&\n7'),
      k('*\n8'),
      k('(\n9'),
      k(')\n0'),
      k('_\n-'),
      k('+\n='),
      k('Backspace', 2, 'm'),
      gap(0.25),
      k('End', 1, 'm'),
    ],
    [k('Tab', 1.5, 'm'), ...al('QWERTYUIOP'), k('{\n['), k('}\n]'), k('|\n\\', 1.5), gap(0.25), k('PgUp', 1, 'm')],
    [k('Caps Lock', 1.75, 'm'), ...al('ASDFGHJKL'), k(':\n;'), k('"\n\''), k('Enter', 2.25, 'b'), gap(0.25), k('PgDn', 1, 'm')],
    [
      k('Shift', 2.25, 'm'),
      ...al('ZXCVBNM'),
      k('<\n,'),
      k('>\n.'),
      k('?\n/'),
      k('Shift', 1.75, 'm'),
      gap(0.25),
      k('\u2191', 1, 'b'),
      gap(1),
    ],
    [
      k('Ctrl', 1.25, 'm'),
      k('Win', 1.25, 'm'),
      k('Alt', 1.25, 'm'),
      k('', 6.25, 'b'),
      k('Fn', 1, 'm'),
      k('Ctrl', 1, 'm'),
      gap(1.25),
      k('\u2190', 1, 'b'),
      k('\u2193', 1, 'b'),
      k('\u2192', 1, 'b'),
    ],
  ];
  const bev = 0.009,
    cache = {},
    cap = (wu) =>
      cache[wu] ||
      (cache[wu] = (() => {
        const w = wu * u - 0.02,
          d = u - 0.02,
          r = 0.014,
          sh = new T.Shape(),
          x = -w / 2,
          y = -d / 2;
        sh.moveTo(x + r, y);
        sh.lineTo(x + w - r, y);
        sh.quadraticCurveTo(x + w, y, x + w, y + r);
        sh.lineTo(x + w, y + d - r);
        sh.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
        sh.lineTo(x + r, y + d);
        sh.quadraticCurveTo(x, y + d, x, y + d - r);
        sh.lineTo(x, y + r);
        sh.quadraticCurveTo(x, y, x + r, y);
        const g = new T.ExtrudeGeometry(sh, {
          depth: 0.045,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: bev,
          bevelSegments: 3,
          curveSegments: 4,
        });
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0.012, 0);
        g.userData.W = w + 2 * bev;
        g.userData.D = d + 2 * bev;
        return g;
      })());
  const keys = [];
  rows.forEach((row, ri) => {
    let x = -8.125 * u;
    const z = (-2.625 + ri + (ri ? 0.25 : 0)) * u;
    for (const e of row) {
      const cx = x + (e.w * u) / 2;
      x += e.w * u;
      if (!e.gap) keys.push({ ...e, cx, z });
    }
  });
  // legend atlas
  let mat = null,
    cells = null;
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const H = 112,
        AW = 2048,
        cv2 = document.createElement('canvas');
      cv2.width = AW;
      cv2.height = 1024;
      const g = cv2.getContext('2d');
      let px = 0,
        py = 0;
      cells = keys.map((e) => {
        const geo = cap(e.w),
          cw = Math.round((H * geo.userData.W) / geo.userData.D);
        if (px + cw > AW) {
          px = 0;
          py += H;
        }
        const c = { x: px, y: py, w: cw, h: H };
        px += cw;
        return c;
      });
      keys.forEach((e, i) => {
        const c = cells[i],
          [bg, fg] = KC[e.t];
        g.fillStyle = bg;
        g.fillRect(c.x, c.y, c.w, c.h);
        g.fillStyle = fg;
        g.textBaseline = 'middle';
        const ff = (s) => `700 ${Math.round(s * H)}px "Helvetica Neue",Helvetica,Arial,sans-serif`,
          lx = c.x + H * 0.24;
        if (pawKey(e)) {
        } else if (paw && e.l === '') {
          g.fillStyle = fg;
          for (let q = 0; q < 3; q++) pawPrint(g, c.x + c.w * (0.3 + q * 0.2), c.y + H * 0.5, H * 0.2);
        } else if (/^[\u2190-\u2193]$/.test(e.l)) {
          g.font = ff(0.4);
          g.textAlign = 'center';
          g.fillText(e.l, c.x + c.w / 2, c.y + H * 0.5);
        } else if (e.l.includes('\n')) {
          const [t, b] = e.l.split('\n');
          g.textAlign = 'left';
          g.font = ff(0.27);
          g.fillText(t, lx, c.y + H * 0.32);
          g.fillText(b, lx, c.y + H * 0.66);
        } else if (e.l.length === 1) {
          g.textAlign = 'left';
          g.font = ff(0.34);
          g.fillText(e.l, lx, c.y + H * 0.36);
        } else if (e.l) {
          g.textAlign = 'left';
          g.font = ff(e.l.length > 6 ? 0.17 : 0.2);
          g.fillText(e.l, lx, c.y + H * 0.34);
        }
      });
      const tex = new T.CanvasTexture(cv2);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.generateMipmaps = true;
      mat = new T.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.5,
        clearcoat: 0.12,
        clearcoatRoughness: 0.5,
        envMapIntensity: 0.55,
      });
      cells.forEach((c) => {
        c.u0 = c.x / AW;
        c.cu = c.w / AW;
        c.v1 = 1 - c.y / 1024;
        c.cv = c.h / 1024;
      });
    } catch (err) {
      mat = null;
    }
  }
  keys.forEach((e, i) => {
    let geo = cap(e.w);
    if (mat) {
      geo = geo.clone();
      const c = cells[i],
        uv = geo.attributes.uv,
        nm = geo.attributes.normal,
        W = geo.userData.W,
        D = geo.userData.D,
        cl = (v) => Math.min(0.985, Math.max(0.015, v));
      for (let j = 0; j < uv.count; j++) {
        if (nm.getY(j) > 0.98) uv.setXY(j, c.u0 + cl(uv.getX(j) / W + 0.5) * c.cu, c.v1 - c.cv + cl(uv.getY(j) / D + 0.5) * c.cv);
        else uv.setXY(j, c.u0 + c.cu * 0.03, c.v1 - c.cv * 0.5);
      }
      uv.needsUpdate = true;
    }
    deco(sq, geo, KC[e.t][0], [e.cx, 0.12, e.z], { orient: true, exact: true, off: -0.006, r: 0.42, cc: 0.15, mat });
  });
  // cat-paw keycaps: a soft raised paw pad (one big pad and four toe beans) on every single-width key
  if (paw) {
    const pm = new T.MeshPhysicalMaterial({
      color: C(o.pad || '#e9618c'),
      roughness: 0.32,
      clearcoat: 0.9,
      clearcoatRoughness: 0.15,
      envMapIntensity: 0.7,
    });
    const pg = (() => {
      const L = [];
      const main = new T.SphereGeometry(0.027, 18, 10);
      main.scale(1.12, 0.34, 0.86);
      main.translate(0, 0.066, 0.012);
      L.push(main);
      for (const [x, z, r] of [
        [-0.032, -0.007, 0.0105],
        [0.032, -0.007, 0.0105],
        [-0.012, -0.026, 0.0115],
        [0.012, -0.026, 0.0115],
      ]) {
        const t = new T.SphereGeometry(r, 14, 8);
        t.scale(1, 0.5, 1.15);
        t.translate(x, 0.066, z);
        L.push(t);
      }
      return mergeG(L);
    })();
    keys.forEach((e) => {
      if (pawKey(e)) deco(sq, pg, null, [e.cx, 0.12, e.z], { orient: true, exact: true, off: -0.006, mat: pm });
    });
  }
}
/* the Paw keyboard, after Ducky's two pictures: round cat-ear keycaps in pinks, little paw prints on some
   letters, and cat-face keycaps on the big keys. The cat faces keep their own coats (calico, grey,
   siamese, ragdoll, bicolour, orange tabby) like the keycaps in the pictures. All drawn in code. */
function drawCatFace(g, x, y, w, h, f) {
  // f: {base, low (lower-face colour or null), patchL, patchR, mask, eyes:'happy'|'dot'|'blue'|'amber'|'wink', tongue, stripes, tabby}
  const cx = x + w / 2,
    s = Math.min(h, w * 0.9);
  g.fillStyle = f.base;
  g.fillRect(x, y, w, h);
  if (f.tabby) {
    g.fillStyle = f.tabby;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.ellipse(x + w * (0.05 + k * 0.07), y + h * 0.5, w * 0.018, h * 0.48, 0.2, 0, 7);
      g.fill();
    }
  }
  if (f.low) {
    g.fillStyle = f.low;
    g.beginPath();
    g.moveTo(x, y + h * 0.62);
    g.quadraticCurveTo(cx - s * 0.12, y + h * 0.44, cx, y + h * 0.4);
    g.quadraticCurveTo(cx + s * 0.12, y + h * 0.44, x + w, y + h * 0.62);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.fill();
  }
  if (f.patchL) {
    g.fillStyle = f.patchL;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w * 0.36, y);
    g.quadraticCurveTo(x + w * 0.3, y + h * 0.3, x, y + h * (f.bigL ? 0.9 : 0.36));
    g.fill();
  }
  if (f.patchR) {
    g.fillStyle = f.patchR;
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(x + w - w * 0.32, y);
    g.quadraticCurveTo(x + w - w * 0.26, y + h * 0.26, x + w, y + h * 0.34);
    g.fill();
  }
  // inner ears at the back corners, where the ear bumps pick up the picture
  g.fillStyle = f.ear || '#f2a7b5';
  for (const ex of [x + w * 0.08, x + w * 0.92]) {
    g.beginPath();
    g.moveTo(ex - s * 0.07, y);
    g.lineTo(ex + s * 0.07, y);
    g.lineTo(ex, y + s * 0.12);
    g.fill();
  }
  if (f.stripes) {
    g.strokeStyle = f.stripes;
    g.lineWidth = s * 0.035;
    g.lineCap = 'round';
    for (const dx of [-0.07, 0, 0.07]) {
      g.beginPath();
      g.moveTo(cx + dx * s, y + h * 0.12);
      g.lineTo(cx + dx * s * 0.8, y + h * 0.28);
      g.stroke();
    }
  }
  if (f.mask) {
    g.fillStyle = f.mask;
    g.beginPath();
    g.ellipse(cx, y + h * 0.6, s * 0.26, s * 0.24, 0, 0, 7);
    g.fill();
  }
  const ey = y + h * 0.56,
    ed = s * 0.22,
    eye = (ex, kind) => {
      g.lineCap = 'round';
      if (kind === 'happy') {
        g.strokeStyle = '#3a2a28';
        g.lineWidth = s * 0.045;
        g.beginPath();
        g.arc(ex, ey + s * 0.02, s * 0.06, Math.PI * 1.15, Math.PI * 1.85);
        g.stroke();
        return;
      }
      if (kind === 'wink') {
        g.strokeStyle = '#3a2a28';
        g.lineWidth = s * 0.045;
        g.beginPath();
        g.moveTo(ex - s * 0.06, ey - s * 0.03);
        g.lineTo(ex + s * 0.05, ey);
        g.lineTo(ex - s * 0.06, ey + s * 0.03);
        g.stroke();
        return;
      }
      const col = kind === 'blue' ? '#5aa7e0' : kind === 'amber' ? '#e0a33a' : '#2b211f';
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(ex, ey, s * 0.055, s * 0.065, 0, 0, 7);
      g.fill();
      if (kind !== 'dot') {
        g.fillStyle = '#1f1716';
        g.beginPath();
        g.ellipse(ex, ey + s * 0.005, s * 0.028, s * 0.04, 0, 0, 7);
        g.fill();
      }
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(ex - s * 0.018, ey - s * 0.022, s * 0.017, 0, 7);
      g.fill();
    };
  eye(cx - ed, f.eyes);
  eye(cx + ed, f.eyes2 || f.eyes);
  if (f.blush) {
    g.fillStyle = f.blush;
    for (const bx of [cx - ed * 1.45, cx + ed * 1.45]) {
      g.beginPath();
      g.ellipse(bx, ey + s * 0.12, s * 0.06, s * 0.035, 0, 0, 7);
      g.fill();
    }
  }
  // nose and mouth
  g.fillStyle = f.nose || '#e0706e';
  g.beginPath();
  g.moveTo(cx - s * 0.03, y + h * 0.66);
  g.lineTo(cx + s * 0.03, y + h * 0.66);
  g.lineTo(cx, y + h * 0.7);
  g.fill();
  g.strokeStyle = f.line || '#3a2a28';
  g.lineWidth = s * 0.025;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(cx - s * 0.035, y + h * 0.7, s * 0.035, 0.1, Math.PI - 0.1);
  g.stroke();
  g.beginPath();
  g.arc(cx + s * 0.035, y + h * 0.7, s * 0.035, 0.1, Math.PI - 0.1);
  g.stroke();
  if (f.tongue) {
    g.fillStyle = '#ef6f86';
    g.beginPath();
    g.ellipse(cx, y + h * 0.77, s * 0.035, s * 0.045, 0, 0, 7);
    g.fill();
  }
  // whiskers
  g.strokeStyle = f.whisk || '#3a2a28';
  g.lineWidth = s * 0.016;
  for (const sd of [-1, 1])
    for (const dy of [-0.02, 0.03]) {
      g.beginPath();
      g.moveTo(cx + sd * s * 0.34, y + h * 0.66 + dy * s);
      g.lineTo(cx + sd * s * 0.48, y + h * 0.64 + dy * s * 1.6);
      g.stroke();
    }
}
const CAT_FACES = {
  calico: { base: '#fbf7f2', patchL: '#3a3437', patchR: '#f08a24', eyes: 'happy', blush: '#f6b1a8', nose: '#f08a6a' },
  grey: { base: '#b6aba3', ear: '#f0b8ae', eyes: 'amber', stripes: '#7d726c', tongue: 1, whisk: '#4a403c' },
  siamese: { base: '#f6dcc4', mask: '#8a4b34', eyes: 'dot', ear: '#7a3f2c', nose: '#3a221a', line: '#3a221a' },
  ragdoll: { base: '#f6cfae', low: '#fdfbf8', eyes: 'blue', ear: '#b77b57', blush: '#f7b6b6', nose: '#f08a5a' },
  bicolour: { base: '#fdfbf8', patchL: '#8d8f99', patchR: '#8d8f99', ear: '#8d8f99', eyes: 'blue' },
  brownwink: { base: '#f6e3d0', patchL: '#8b6a5a', bigL: 1, eyes: 'wink', eyes2: 'dot', blush: '#f4b3a0', ear: '#8b6a5a' },
  creamy: { base: '#fbf3ea', patchL: '#d9a77a', patchR: '#9a7a68', eyes: 'dot', ear: '#d9a77a', blush: '#f6b8b0' },
  greyblue: { base: '#d6d4d8', eyes: 'blue', ear: '#b8b4ba' },
  orange: { base: '#f7c79a', tabby: '#e2a06a', eyes: 'dot', ear: '#e7a576', whisk: '#6a4a3a' },
};
function kbCat(sq) {
  const u = 0.118,
    k = (l, w = 1, t = 'a') => ({ l, w, t }),
    gap = (w) => ({ w, gap: true }),
    F = (n) => k('F' + n, 1, n > 4 && n < 9 ? 'm' : 'a');
  const al = (str) => [...str].map((c) => k(c));
  const rows = [
    [
      k('Esc', 1, 'b'),
      gap(0.25),
      F(1),
      F(2),
      F(3),
      F(4),
      gap(0.25),
      F(5),
      F(6),
      F(7),
      F(8),
      gap(0.25),
      F(9),
      F(10),
      F(11),
      F(12),
      gap(0.5),
      k('Delete', 1, 'm'),
      k('Home', 1, 'm'),
    ],
    [
      k('~\n`'),
      k('!\n1'),
      k('@\n2'),
      k('#\n3'),
      k('$\n4'),
      k('%\n5'),
      k('^\n6'),
      k('&\n7'),
      k('*\n8'),
      k('(\n9'),
      k(')\n0'),
      k('_\n-'),
      k('+\n='),
      k('Backspace', 2, 'm'),
      gap(0.25),
      k('End', 1, 'm'),
    ],
    [k('Tab', 1.5, 'm'), ...al('QWERTYUIOP'), k('{\n['), k('}\n]'), k('|\n\\', 1.5), gap(0.25), k('PgUp', 1, 'm')],
    [k('Caps Lock', 1.75, 'm'), ...al('ASDFGHJKL'), k(':\n;'), k('"\n\''), k('Enter', 2.25, 'b'), gap(0.25), k('PgDn', 1, 'm')],
    [
      k('Shift', 2.25, 'm'),
      ...al('ZXCVBNM'),
      k('<\n,'),
      k('>\n.'),
      k('?\n/'),
      k('Shift', 1.75, 'm'),
      gap(0.25),
      k('\u2191', 1, 'b'),
      gap(1),
    ],
    [
      k('Ctrl', 1.25, 'm'),
      k('Win', 1.25, 'm'),
      k('Alt', 1.25, 'm'),
      k('', 6.25, 'b'),
      k('Fn', 1, 'm'),
      k('Ctrl', 1, 'm'),
      gap(1.25),
      k('\u2190', 1, 'b'),
      k('\u2193', 1, 'b'),
      k('\u2192', 1, 'b'),
    ],
  ];
  // which keys wear a cat face (row, label) and which letters get a little paw print
  const FACE = {
    '0Esc': 'grey',
    '1Backspace': 'calico',
    '2Tab': 'bicolour',
    '2|\n\\': 'siamese',
    '3Caps Lock': 'greyblue',
    '3Enter': 'ragdoll',
    '4Shift': 'brownwink',
    '5Ctrl': 'creamy',
    '5Win': 'greyblue',
    '5Alt': 'calico',
    5: 'orange',
    '5Fn': 'siamese',
    '4Shift2': 'ragdoll',
  };
  const PAWS = new Set(['W', 'A', 'S', 'D', 'E', 'J', 'O']);
  const PINK = ['#f9cfdc', '#f6c1d1', '#f2afc4', '#ec9ab5', '#e386a6'];
  // round cat-ear keycaps: a soft rounded cap with two little ear bumps at the back corners
  const cache = {},
    cap = (wu) =>
      cache[wu] ||
      (cache[wu] = (() => {
        const w = wu * u - 0.022,
          d = u - 0.022,
          r = 0.02,
          sh = new T.Shape(),
          x = -w / 2,
          y = -d / 2;
        sh.moveTo(x + r, y);
        sh.lineTo(x + w - r, y);
        sh.quadraticCurveTo(x + w, y, x + w, y + r);
        sh.lineTo(x + w, y + d - r);
        sh.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
        sh.lineTo(x + r, y + d);
        sh.quadraticCurveTo(x, y + d, x, y + d - r);
        sh.lineTo(x, y + r);
        sh.quadraticCurveTo(x, y, x + r, y);
        const g = new T.ExtrudeGeometry(sh, {
          depth: 0.05,
          bevelEnabled: true,
          bevelThickness: 0.018,
          bevelSize: 0.012,
          bevelSegments: 4,
          curveSegments: 5,
        });
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0.012, 0);
        const top = 0.012 + 0.05 + 0.018,
          ears = [];
        for (const sx of [-1, 1]) {
          const e = new T.ConeGeometry(0.019, 0.026, 14, 1);
          e.scale(1, 1, 0.7);
          e.translate(sx * (w / 2 - 0.02), top + 0.009, -d / 2 + 0.016);
          ears.push(e);
        }
        const parts = [g, ...ears],
          P = [],
          N = [],
          U = [],
          E = [];
        for (const p0 of parts) {
          const p = p0.index ? p0.toNonIndexed() : p0,
            isEar = p0 !== g,
            pa = p.attributes.position,
            na = p.attributes.normal,
            ua = p.attributes.uv;
          for (let i = 0; i < pa.count; i++) {
            P.push(pa.getX(i), pa.getY(i), pa.getZ(i));
            N.push(na.getX(i), na.getY(i), na.getZ(i));
            if (isEar) U.push(pa.getX(i), -pa.getZ(i));
            else U.push(ua.getX(i), ua.getY(i));
            E.push(isEar ? 1 : 0);
          }
        }
        const m = new T.BufferGeometry();
        m.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        m.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
        m.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
        m.setAttribute('ear', new T.Float32BufferAttribute(E, 1));
        m.userData.W = w + 2 * 0.012;
        m.userData.D = d + 2 * 0.012;
        return m;
      })());
  const keys = [];
  let shifts = 0;
  rows.forEach((row, ri) => {
    let x = -8.125 * u;
    const z = (-2.625 + ri + (ri ? 0.25 : 0)) * u;
    for (const e of row) {
      const cx = x + (e.w * u) / 2;
      x += e.w * u;
      if (e.gap) continue;
      let id = ri + e.l;
      if (e.l === 'Shift') {
        shifts++;
        if (shifts === 2) id = '4Shift2';
      }
      const face = FACE[id] || null,
        hsh = (ri * 31 + Math.round(cx * 100)) % 5;
      keys.push({
        ...e,
        cx,
        z,
        ri,
        face,
        paw: PAWS.has(e.l),
        bg: face ? CAT_FACES[face].base : ri < 2 ? PINK[2 + (hsh % 3)] : PINK[hsh % 3],
        fg: '#a2456a',
      });
    }
  });
  let mat = null,
    cells = null;
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const H = 150,
        AW = 2048,
        AH = 2048,
        cv2 = document.createElement('canvas');
      cv2.width = AW;
      cv2.height = AH;
      const g = cv2.getContext('2d');
      let px = 0,
        py = 0;
      cells = keys.map((e) => {
        const geo = cap(e.w),
          cw = Math.round((H * geo.userData.W) / geo.userData.D);
        if (px + cw > AW) {
          px = 0;
          py += H;
        }
        const c = { x: px, y: py, w: cw, h: H };
        px += cw;
        return c;
      });
      keys.forEach((e, i) => {
        const c = cells[i];
        g.save();
        g.beginPath();
        g.rect(c.x, c.y, c.w, c.h);
        g.clip();
        if (e.face) {
          drawCatFace(g, c.x, c.y, c.w, c.h, CAT_FACES[e.face]);
        } else {
          g.fillStyle = e.bg;
          g.fillRect(c.x, c.y, c.w, c.h);
          g.fillStyle = e.fg;
          g.textBaseline = 'middle';
          g.textAlign = 'center';
          const ff = (s) => `800 ${Math.round(s * H)}px "M PLUS Rounded 1c","Arial Rounded MT Bold",Helvetica,Arial,sans-serif`,
            mx = c.x + c.w / 2,
            my = c.y + H * 0.56;
          if (/^[\u2190-\u2193]$/.test(e.l)) {
            g.font = ff(0.36);
            g.fillText(e.l, mx, my);
          } else if (e.l.includes('\n')) {
            const [t, b] = e.l.split('\n');
            g.font = ff(0.24);
            g.fillText(t + ' ' + b, mx, my);
          } else if (e.l.length === 1) {
            g.font = ff(0.36);
            g.fillText(e.l, mx, my);
          } else if (e.l) {
            g.font = ff(e.l.length > 6 ? 0.16 : 0.2);
            g.fillText(e.l, mx, my);
          }
          if (e.paw) {
            g.fillStyle = '#8a4a3c';
            pawPrint(g, c.x + c.w * 0.8, c.y + H * 0.5, H * 0.085);
          }
        }
        g.restore();
      });
      const tex = new T.CanvasTexture(cv2);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.generateMipmaps = true;
      mat = new T.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.55,
        clearcoat: 0.1,
        clearcoatRoughness: 0.6,
        envMapIntensity: 0.5,
      });
      cells.forEach((c) => {
        c.u0 = c.x / AW;
        c.cu = c.w / AW;
        c.v1 = 1 - c.y / AH;
        c.cv = c.h / AH;
      });
    } catch (err) {
      mat = null;
    }
  }
  // every key without a cat face is a clear resin paw keycap after Ducky's picture: a glassy block with a paw on top,
  // a soft pink-lilac pad and four pink toe beans set inside, and the white switch showing through
  const PAW = (() => {
    const w = u - 0.026,
      d = u - 0.026,
      r = 0.016,
      bev = 0.007,
      dep = 0.026,
      sh = new T.Shape(),
      x = -w / 2,
      y = -d / 2;
    sh.moveTo(x + r, y);
    sh.lineTo(x + w - r, y);
    sh.quadraticCurveTo(x + w, y, x + w, y + r);
    sh.lineTo(x + w, y + d - r);
    sh.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    sh.lineTo(x + r, y + d);
    sh.quadraticCurveTo(x, y + d, x, y + d - r);
    sh.lineTo(x, y + r);
    sh.quadraticCurveTo(x, y, x + r, y);
    const body = new T.ExtrudeGeometry(sh, {
      depth: dep,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 4,
      curveSegments: 5,
    });
    body.rotateX(-Math.PI / 2);
    body.translate(0, 0.024 + bev, 0);
    const top = 0.024 + 2 * bev + dep,
      beans = [
        [0, 0.013, 0.025, 0.78],
        [-0.032, -0.01, 0.0118, 1],
        [-0.0125, -0.03, 0.0122, 1],
        [0.0125, -0.03, 0.0122, 1],
        [0.032, -0.01, 0.0118, 1],
      ];
    /** @type {T.BufferGeometry[]} */
    const clear = [body],
      pink = [],
      toes = [];
    beans.forEach(([bx, bz, br, sy], q) => {
      const o = new T.SphereGeometry(br * 1.32, 22, 14);
      o.scale(1, sy * 0.8, 1);
      o.translate(bx, top + br * 0.25, bz);
      clear.push(o);
      const p = new T.SphereGeometry(br, 20, 12);
      p.scale(1, sy * 0.75, 1);
      p.translate(bx, top + br * 0.22, bz);
      (q ? toes : pink).push(p);
    });
    const sw = new T.BoxGeometry(0.05, 0.03, 0.05);
    sw.translate(0, 0.03, 0);
    const stem = new T.BoxGeometry(0.012, 0.022, 0.004),
      stem2 = new T.BoxGeometry(0.004, 0.022, 0.012);
    stem.translate(0, 0.05, 0);
    stem2.translate(0, 0.05, 0);
    const M = (o) => new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.15 }, o));
    return {
      geos: [
        [
          mergeG(clear),
          M({
            color: C('#f3e9f7'),
            transparent: true,
            opacity: 0.5,
            roughness: 0.02,
            clearcoat: 1,
            clearcoatRoughness: 0.02,
            envMapIntensity: 2.2,
            depthWrite: false,
            side: T.DoubleSide,
            specularIntensity: 1,
          }),
        ],
        [
          mergeG(pink),
          M({
            color: C('#d488cf'),
            emissive: C('#3a0f36'),
            roughness: 0.22,
            clearcoat: 1,
            clearcoatRoughness: 0.05,
            transparent: true,
            opacity: 0.92,
          }),
        ],
        [
          mergeG(toes),
          M({
            color: C('#cf6db8'),
            emissive: C('#3a0f36'),
            roughness: 0.22,
            clearcoat: 1,
            clearcoatRoughness: 0.05,
            transparent: true,
            opacity: 0.92,
          }),
        ],
        [mergeG([sw, stem, stem2]), M({ color: C('#fbf4f6'), roughness: 0.5, clearcoat: 0.2 })],
      ],
    };
  })();
  keys.forEach((e, i) => {
    if (!e.face) {
      for (const [g, m] of PAW.geos) deco(sq, g, null, [e.cx, 0.12, e.z], { orient: true, exact: true, off: -0.006, mat: m });
      return;
    }
    let geo = cap(e.w);
    if (mat) {
      geo = geo.clone();
      const c = cells[i],
        uv = geo.attributes.uv,
        nm = geo.attributes.normal,
        ear = geo.attributes.ear,
        W = geo.userData.W,
        D = geo.userData.D,
        cl = (v) => Math.min(0.985, Math.max(0.015, v));
      for (let j = 0; j < uv.count; j++) {
        if (nm.getY(j) > 0.98 || ear.getX(j) > 0.5)
          uv.setXY(j, c.u0 + cl(uv.getX(j) / W + 0.5) * c.cu, c.v1 - c.cv + cl(uv.getY(j) / D + 0.5) * c.cv);
        else uv.setXY(j, c.u0 + c.cu * 0.5, c.v1 - c.cv * 0.93);
      }
      uv.needsUpdate = true;
    }
    deco(sq, geo, e.bg, [e.cx, 0.12, e.z], { orient: true, exact: true, off: -0.006, r: 0.5, cc: 0.1, mat });
  });
}

export { kb75, kbCat };
