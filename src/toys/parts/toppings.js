import * as T from '../../lib/three.js';
import { C } from '../../lib/util.js';
import { deco } from '../../render/deco.js';
import { planes, star } from '../../shapes/geometry.js';

// a small flat five-point star, for sequins inside the clear jellies
let STARG = null;
const starGeo = () => {
  if (STARG) return STARG;
  const sh = new T.Shape();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2,
      r = k % 2 ? 0.42 : 1;
    sh[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new T.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
  g.translate(0, 0, -0.125);
  g.rotateX(Math.PI / 2);
  return (STARG = g);
};
// merge a few simple shapes into one geometry, for toppings made of parts
const mergeG = (list) => {
  const P = [],
    Nn = [];
  for (const g of list) {
    const n = g.index ? g.toNonIndexed() : g;
    P.push(...n.attributes.position.array);
    Nn.push(...n.attributes.normal.array);
  }
  const r = new T.BufferGeometry();
  r.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  r.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
  return r;
};
// evenly spread points on the top face, away from the edges, for toppings
function topSpots(sq, n, ex, ez) {
  const ids = [];
  for (let i = 0; i < sq.N; i++) {
    const y = sq.rn[i * 3 + 1],
      x = sq.rest[i * 3],
      z = sq.rest[i * 3 + 2];
    if (y > 0.85 && Math.abs(x) < ex && Math.abs(z) < ez) ids.push(i);
  }
  const out = [];
  let best = ids[0],
    bd = 1e9;
  for (const i of ids) {
    const d = sq.rest[i * 3] ** 2 + sq.rest[i * 3 + 2] ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  const dist = ids.map(() => 1e9);
  let cur = best;
  for (let k = 0; k < n; k++) {
    out.push(cur);
    let far = 0,
      fd = -1;
    ids.forEach((i, q) => {
      const d = (sq.rest[i * 3] - sq.rest[cur * 3]) ** 2 + (sq.rest[i * 3 + 2] - sq.rest[cur * 3 + 2]) ** 2;
      if (d < dist[q]) dist[q] = d;
      if (dist[q] > fd) {
        fd = dist[q];
        far = i;
      }
    });
    cur = far;
  }
  return out;
}
// toppings: each is built standing up along +y with its base at the surface
const TOP = {
  berry: () => {
    const g = new T.LatheGeometry(
      [
        [0.002, 0],
        [0.045, 0.03],
        [0.072, 0.08],
        [0.078, 0.12],
        [0.058, 0.158],
        [0.001, 0.168],
      ].map(([x, y]) => new T.Vector2(x, y)),
      18,
    );
    g.translate(0, -0.03, 0);
    return g;
  },
  leaf: () => {
    const g = new T.ConeGeometry(0.075, 0.035, 7);
    g.translate(0, 0.15, 0);
    return g;
  },
  kiwi: () => {
    const g = new T.CylinderGeometry(0.12, 0.12, 0.026, 28);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.05, 0);
    return g;
  },
  kiwiIn: () => {
    const g = new T.CylinderGeometry(0.045, 0.045, 0.03, 18);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.05, 0);
    return g;
  },
  orange: () => {
    const g = new T.CylinderGeometry(0.13, 0.13, 0.03, 24, 1, false, -Math.PI / 2, Math.PI);
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.02, 0);
    return g;
  },
  blue: () => {
    const g = new T.SphereGeometry(0.045, 14, 10);
    g.translate(0, 0.02, 0);
    return g;
  },
  choco: () => {
    const L = [];
    for (const x of [-0.042, 0.042])
      for (const y of [0.05, 0.13, 0.21]) {
        const b = new T.BoxGeometry(0.078, 0.074, 0.04);
        b.translate(x, y, 0.012);
        L.push(b);
      }
    const back = new T.BoxGeometry(0.17, 0.25, 0.024);
    back.translate(0, 0.13, -0.008);
    L.push(back);
    const g = mergeG(L);
    g.rotateZ(0.22);
    g.translate(0, -0.05, 0);
    return g;
  },
  chunk: () => {
    const g = new T.BoxGeometry(0.07, 0.05, 0.06);
    g.rotateY(0.5);
    g.rotateZ(0.3);
    g.translate(0, 0.01, 0);
    return g;
  },
  candy: () => {
    const b = new T.SphereGeometry(0.045, 14, 10);
    b.scale(1.45, 1, 1);
    const l = new T.ConeGeometry(0.036, 0.05, 8);
    l.rotateZ(Math.PI / 2);
    l.translate(-0.085, 0, 0);
    const r = new T.ConeGeometry(0.036, 0.05, 8);
    r.rotateZ(-Math.PI / 2);
    r.translate(0.085, 0, 0);
    const g = mergeG([b, l, r]);
    g.translate(0, 0.03, 0);
    return g;
  },
  lolly: () => {
    const g = new T.CylinderGeometry(0.09, 0.09, 0.03, 28);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0.2, 0);
    return g;
  },
  swirl: () => {
    const g = new T.TorusGeometry(0.05, 0.012, 8, 24);
    g.translate(0, 0.2, 0.018);
    return g;
  },
  stick: () => {
    const g = new T.CylinderGeometry(0.011, 0.011, 0.2, 8);
    g.translate(0, 0.08, 0);
    return g;
  },
  sprink: () => {
    const g = new T.CylinderGeometry(0.014, 0.014, 0.07, 6);
    g.rotateZ(Math.PI / 2);
    g.translate(0, 0.008, 0);
    return g;
  },
};
/* real-looking toppings for the fruit and choco butters.
   Every texture is drawn here in code (no photos), so nothing outside the game is copied.
   Each kind is built once and shared; the textures are small (256 to 512 px) to stay light on phones. */
const RT = (() => {
  const can = typeof document !== 'undefined' && !!document.createElement;
  const cache = {};
  const once = (k, f) => cache[k] || (cache[k] = f());
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rr = (a, b) => a + (b - a) * rnd();
  const canvasTex = (w, h, draw, srgb = true) => {
    if (!can) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = T.RepeatWrapping;
    return t;
  };
  const phys = (o) => new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25 }, o));
  const noise = (g, w, h, n, cols, rad) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.globalAlpha = rr(0.05, 0.18);
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, rr(rad[0], rad[1]), rr(rad[0], rad[1]), rnd() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  // ---- strawberry -------------------------------------------------------
  const SPROF = [
    [0, 0],
    [0.012, 0.006],
    [0.03, 0.022],
    [0.05, 0.05],
    [0.066, 0.085],
    [0.076, 0.118],
    [0.079, 0.145],
    [0.074, 0.165],
    [0.058, 0.181],
    [0.032, 0.19],
    [0.0, 0.192],
  ];
  const sRad = (v) => {
    const y = v * 0.192;
    for (let i = 1; i < SPROF.length; i++)
      if (SPROF[i][1] >= y) {
        const a = SPROF[i - 1],
          b = SPROF[i],
          f = (y - a[1]) / (b[1] - a[1] || 1);
        return a[0] + (b[0] - a[0]) * f;
      }
    return 0;
  };
  const berrySkin = () =>
    once('bsk', () => {
      const W = 512,
        H = 256,
        seeds = [];
      for (let r = 0; r < 17; r++) {
        const v = 0.06 + r * 0.05;
        if (v > 0.9) break;
        const n = Math.max(5, Math.round((26 * sRad(v)) / 0.079));
        for (let k = 0; k < n; k++) seeds.push([(k + (r % 2) * 0.5) / n + rr(-0.012, 0.012), v + rr(-0.01, 0.01)]);
      }
      const map = canvasTex(W, H, (g) => {
        const gr = g.createLinearGradient(0, H, 0, 0);
        gr.addColorStop(0, '#b30d24');
        gr.addColorStop(0.55, '#d0162c');
        gr.addColorStop(0.86, '#d81e30');
        gr.addColorStop(1, '#b9122a');
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
        noise(g, W, H, 900, ['#8e0a1c', '#f03a46', '#ff6a5a', '#a8122a'], [2, 9]);
        for (const [u, v] of seeds) {
          const x = u * W,
            y = H - v * H;
          for (const dx of [-W, 0, W]) {
            g.fillStyle = 'rgba(120,8,22,.55)';
            g.beginPath();
            g.ellipse(x + dx, y, 5.5, 4.2, 0, 0, 7);
            g.fill();
            g.fillStyle = '#e9c55a';
            g.beginPath();
            g.ellipse(x + dx, y - 0.5, 2.6, 2.1, 0, 0, 7);
            g.fill();
            g.fillStyle = 'rgba(255,250,210,.9)';
            g.fillRect(x + dx - 0.8, y - 1.6, 1.2, 1);
          }
        }
      });
      const bump = canvasTex(
        W,
        H,
        (g) => {
          g.fillStyle = '#808080';
          g.fillRect(0, 0, W, H);
          for (const [u, v] of seeds) {
            const x = u * W,
              y = H - v * H;
            for (const dx of [-W, 0, W]) {
              const rg = g.createRadialGradient(x + dx, y, 0, x + dx, y, 6.5);
              rg.addColorStop(0, '#9a9a9a');
              rg.addColorStop(0.35, '#3a3a3a');
              rg.addColorStop(1, '#808080');
              g.fillStyle = rg;
              g.fillRect(x + dx - 7, y - 7, 14, 14);
            }
          }
        },
        false,
      );
      return phys({
        map,
        bumpMap: bump,
        bumpScale: 0.004,
        roughness: 0.32,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        color: 0xffffff,
      });
    });
  const leafMat = () =>
    once('leaf', () =>
      phys({
        color: C('#3f7f2a'),
        roughness: 0.55,
        clearcoat: 0.2,
        side: T.DoubleSide,
        map: canvasTex(128, 128, (g, w, h) => {
          g.fillStyle = '#4f9a35';
          g.fillRect(0, 0, w, h);
          noise(g, w, h, 160, ['#2f6e22', '#78b84a', '#3d8a2a'], [2, 7]);
        }),
      }),
    );
  const calyx = () => {
    const L = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + rr(-0.12, 0.12),
        len = rr(0.06, 0.085),
        sh = new T.Shape();
      sh.moveTo(0, -0.008);
      sh.quadraticCurveTo(len * 0.5, -0.026, len, 0);
      sh.quadraticCurveTo(len * 0.5, 0.026, 0, 0.008);
      sh.lineTo(0, -0.008);
      const g = new T.ShapeGeometry(sh, 5);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, -x * x * 1.4);
      }
      g.rotateX(-Math.PI / 2);
      g.rotateY(-a);
      L.push(g);
    }
    const hub = new T.SphereGeometry(0.034, 16, 8);
    hub.scale(1, 0.28, 1);
    hub.translate(0, 0.002, 0);
    L.push(hub);
    const st = new T.CylinderGeometry(0.006, 0.009, 0.04, 8);
    st.translate(0, 0.02, 0);
    L.push(st);
    return L;
  };
  const strawberry = () =>
    once('straw', () => {
      const lat = new T.LatheGeometry(
        SPROF.map(([x, y]) => new T.Vector2(x, y)),
        40,
      );
      // a slightly lumpy, heart-like body
      const p = lat.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          a = Math.atan2(z, x),
          s = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5) * Math.sin(y * 40);
        p.setX(i, x * s * 1.06);
        p.setZ(i, z * s * 0.94);
      }
      lat.computeVertexNormals();
      lat.translate(0, -0.03, 0);
      // sits tip down in the butter with its leafy top up
      const cg = mergeParts(calyx());
      cg.translate(0, 0.192 - 0.03 - 0.001, 0);
      return {
        parts: [
          [lat, strawberryMat()],
          [cg, leafMat()],
        ],
      };
    });
  const strawberryMat = () => berrySkin();
  // a strawberry cut in half lengthways, lying on its back with the cut face up
  const halfBerry = () =>
    once('half', () => {
      const lat = new T.LatheGeometry(
        SPROF.map(([x, y]) => new T.Vector2(x, y)),
        24,
        Math.PI,
        Math.PI,
      );
      const face = new T.Shape();
      const pts = SPROF.map(([x, y]) => [x * 1.06, y]);
      face.moveTo(0, 0);
      for (const [x, y] of pts) face.lineTo(x, y);
      for (let i = pts.length - 1; i >= 0; i--) face.lineTo(-pts[i][0], pts[i][1]);
      const fg = new T.ShapeGeometry(face, 6);
      const fp = fg.attributes.position,
        fuv = fg.attributes.uv;
      for (let i = 0; i < fp.count; i++) fuv.setXY(i, fp.getX(i) / 0.17 + 0.5, fp.getY(i) / 0.192);
      const lp = lat.attributes.position;
      for (let i = 0; i < lp.count; i++) lp.setX(i, lp.getX(i) * 1.06);
      lat.computeVertexNormals();
      const faceMat = once('hface', () =>
        phys({
          roughness: 0.32,
          clearcoat: 0.8,
          clearcoatRoughness: 0.1,
          color: C('#d8d0d0'),
          map: canvasTex(256, 256, (g, w, h) => {
            const path = (s) => {
              g.beginPath();
              g.moveTo(w * 0.5, h);
              for (const [x, y] of pts) g.lineTo(w * (0.5 + (x / 0.17) * s), h - (y / 0.192) * h * (s * 0.98 + 0.02));
              for (let i = pts.length - 1; i >= 0; i--)
                g.lineTo(w * (0.5 - (pts[i][0] / 0.17) * s), h - (pts[i][1] / 0.192) * h * (s * 0.98 + 0.02));
              g.closePath();
            };
            g.fillStyle = '#c4142c';
            g.fillRect(0, 0, w, h);
            path(0.97);
            g.fillStyle = '#e0303e';
            g.fill();
            path(0.72);
            const rg = g.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.4);
            rg.addColorStop(0, '#f0b4ae');
            rg.addColorStop(0.45, '#de5560');
            rg.addColorStop(1, '#c41c32');
            g.fillStyle = rg;
            g.fill();
            g.strokeStyle = 'rgba(255,232,226,.55)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(w * 0.5, h * 0.97);
            g.lineTo(w * 0.5, h * 0.2);
            g.stroke();
            g.lineWidth = 1.3;
            for (let k = 0; k < 26; k++) {
              const y = h * rr(0.3, 0.92),
                s = rnd() < 0.5 ? -1 : 1;
              g.strokeStyle = 'rgba(255,226,220,.3)';
              g.beginPath();
              g.moveTo(w * 0.5, y);
              g.quadraticCurveTo(w * (0.5 + s * 0.12), y - h * 0.05, w * (0.5 + s * rr(0.2, 0.3)), y - h * rr(0.08, 0.16));
              g.stroke();
            }
            noise(g, w, h, 240, ['#ffffff', '#d61f35'], [1.5, 4]);
          }),
        }),
      );
      // the half lies on its back: cut face up, tip pointing sideways, half its depth in the butter
      fg.rotateY(Math.PI / 2);
      const turn = (g) => {
        g.rotateZ(Math.PI / 2);
        g.translate(0.096, 0.038, 0);
        return g;
      };
      return {
        parts: [
          [turn(lat), berrySkin()],
          [turn(fg), faceMat],
        ],
      };
    });
  // ---- kiwi -------------------------------------------------------------
  const kiwi = () =>
    once('kiwi', () => {
      const g = new T.CylinderGeometry(0.125, 0.125, 0.028, 40);
      g.rotateX(Math.PI / 2);
      g.translate(0, 0.045, 0);
      const cap = canvasTex(512, 512, (c, w, h) => {
        const cx = w / 2,
          cy = h / 2,
          R = w / 2;
        c.fillStyle = '#6a4a26';
        c.fillRect(0, 0, w, h);
        const rg = c.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 0.95);
        rg.addColorStop(0, '#dfe7a2');
        rg.addColorStop(0.3, '#9fcb34');
        rg.addColorStop(0.75, '#5fa216');
        rg.addColorStop(0.97, '#4d8c12');
        rg.addColorStop(1, '#7a5a30');
        c.fillStyle = rg;
        c.beginPath();
        c.arc(cx, cy, R * 0.965, 0, 7);
        c.fill();
        for (let k = 0; k < 180; k++) {
          const a = rnd() * 7,
            r0 = R * rr(0.38, 0.5),
            r1 = R * rr(0.75, 0.95);
          c.strokeStyle = `rgba(${rnd() < 0.5 ? '214,236,150' : '90,150,20'},${rr(0.15, 0.35)})`;
          c.lineWidth = rr(1, 3);
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
          c.stroke();
        }
        const core = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.3);
        core.addColorStop(0, '#fbf9e4');
        core.addColorStop(0.7, '#f1f0c2');
        core.addColorStop(1, 'rgba(225,235,160,0)');
        c.fillStyle = core;
        c.beginPath();
        c.ellipse(cx, cy, R * 0.3, R * 0.26, 0.4, 0, 7);
        c.fill();
        for (let k = 0; k < 70; k++) {
          const a = (k / 70) * Math.PI * 2 + rr(-0.03, 0.03),
            rad = R * (k % 2 ? 0.36 : 0.31) + rr(-4, 4);
          c.save();
          c.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
          c.rotate(a);
          c.fillStyle = '#120d08';
          c.beginPath();
          c.ellipse(0, 0, rr(5, 7.5), rr(2.2, 3), 0, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,.35)';
          c.fillRect(-2, -1.4, 2, 1);
          c.restore();
        }
        c.strokeStyle = '#5a3e1f';
        c.lineWidth = R * 0.04;
        c.beginPath();
        c.arc(cx, cy, R * 0.975, 0, 7);
        c.stroke();
      });
      const side = canvasTex(256, 32, (c, w, h) => {
        c.fillStyle = '#6b4a28';
        c.fillRect(0, 0, w, h);
        noise(c, w, h, 300, ['#3d2a14', '#8a6a3c', '#a08050'], [1, 3]);
      });
      const top = phys({
        map: cap,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        emissive: 0x2a3a08,
        emissiveMap: cap,
        emissiveIntensity: 0.25,
      });
      const sk = phys({ map: side, roughness: 0.85, clearcoat: 0, envMapIntensity: 0.5 });
      return { parts: [[g, [sk, top, top]]] };
    });
  // ---- orange half-slice ---------------------------------------------------
  const orange = () =>
    once('orange', () => {
      const g = new T.CylinderGeometry(0.135, 0.135, 0.03, 40, 1, false, -Math.PI / 2, Math.PI);
      g.rotateX(-Math.PI / 2);
      g.translate(0, -0.025, 0);
      const cap = canvasTex(512, 512, (c, w, h) => {
        const cx = w / 2,
          cy = h / 2,
          R = w / 2;
        c.fillStyle = '#f08a12';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff1d2';
        c.beginPath();
        c.arc(cx, cy, R * 0.93, 0, 7);
        c.fill();
        const n = 11;
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * Math.PI * 2 + 0.03,
            a1 = ((k + 1) / n) * Math.PI * 2 - 0.03;
          c.save();
          c.beginPath();
          c.moveTo(cx + Math.cos((a0 + a1) / 2) * R * 0.12, cy + Math.sin((a0 + a1) / 2) * R * 0.12);
          c.arc(cx, cy, R * 0.86, a0, a1);
          c.closePath();
          c.clip();
          const rg = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.86);
          rg.addColorStop(0, '#ffb340');
          rg.addColorStop(0.5, '#fb8c10');
          rg.addColorStop(1, '#f07800');
          c.fillStyle = rg;
          c.fillRect(0, 0, w, h);
          for (let q = 0; q < 110; q++) {
            const a = rr(a0, a1),
              r = R * rr(0.15, 0.84);
            c.save();
            c.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            c.rotate(a);
            c.fillStyle = `rgba(255,${Math.round(rr(170, 205))},90,${rr(0.2, 0.45)})`;
            c.beginPath();
            c.ellipse(0, 0, rr(7, 14), rr(2, 3.5), 0, 0, 7);
            c.fill();
            c.restore();
          }
          c.restore();
        }
        const core = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.14);
        core.addColorStop(0, '#fff6e2');
        core.addColorStop(1, 'rgba(255,240,210,0)');
        c.fillStyle = core;
        c.beginPath();
        c.arc(cx, cy, R * 0.14, 0, 7);
        c.fill();
        noise(c, w, h, 0, [], [1, 1]);
        c.strokeStyle = '#e9780c';
        c.lineWidth = R * 0.05;
        c.beginPath();
        c.arc(cx, cy, R * 0.97, 0, 7);
        c.stroke();
      });
      const peel = canvasTex(256, 32, (c, w, h) => {
        c.fillStyle = '#f08a12';
        c.fillRect(0, 0, w, h);
        noise(c, w, h, 500, ['#d06a08', '#ffab3a', '#c75f05'], [1, 2.5]);
      });
      const top = phys({
        map: cap,
        roughness: 0.22,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        emissive: 0x5a2400,
        emissiveMap: cap,
        emissiveIntensity: 0.1,
      });
      return { parts: [[g, [phys({ map: peel, roughness: 0.5, clearcoat: 0.4 }), top, top]]] };
    });
  // ---- blueberry ----------------------------------------------------------
  const blueberry = () =>
    once('blue', () => {
      const g = new T.SphereGeometry(0.046, 22, 16);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          r = Math.hypot(x, z);
        let ny = y * 0.86;
        if (y > 0 && r < 0.024) ny -= 0.009 * (1 - r / 0.024);
        p.setY(i, ny);
      }
      g.computeVertexNormals();
      g.translate(0, 0.024, 0);
      const map = canvasTex(256, 128, (c, w, h) => {
        c.fillStyle = '#1f2552';
        c.fillRect(0, 0, w, h);
        noise(c, w, h, 260, ['#6f7fb0', '#3a4479', '#161b40', '#2c3468'], [3, 10]);
        c.fillStyle = '#16152c';
        c.fillRect(0, 0, w, h * 0.06);
        for (let k = 0; k < 5; k++) {
          const x = ((k + 0.5) / 5) * w;
          c.beginPath();
          c.moveTo(x - w * 0.06, h * 0.05);
          c.lineTo(x, h * 0.13);
          c.lineTo(x + w * 0.06, h * 0.05);
          c.fill();
        }
      });
      return { parts: [[g, phys({ map, roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5 })]] };
    });
  // ---- chocolate ----------------------------------------------------------
  const chocoMat = () =>
    once('cm', () =>
      phys({
        color: C('#3b1d0f'),
        roughness: 0.32,
        clearcoat: 0.55,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.6,
        map: canvasTex(128, 128, (c, w, h) => {
          c.fillStyle = '#ffffff';
          c.fillRect(0, 0, w, h);
          noise(c, w, h, 90, ['#e8dcd4', '#ffffff', '#d9c8bc'], [4, 14]);
        }),
      }),
    );
  const snapMat = () =>
    once('sm', () =>
      phys({
        color: C('#4a2614'),
        envMapIntensity: 0.4,
        roughness: 0.85,
        clearcoat: 0,
        bumpScale: 0.002,
        bumpMap: canvasTex(
          128,
          128,
          (c, w, h) => {
            c.fillStyle = '#808080';
            c.fillRect(0, 0, w, h);
            noise(c, w, h, 500, ['#202020', '#ffffff'], [1, 4]);
          },
          false,
        ),
      }),
    );
  const milkMat = () =>
    once('mm', () =>
      phys({
        color: C('#5a3019'),
        roughness: 0.5,
        clearcoat: 0.15,
        clearcoatRoughness: 0.4,
        envMapIntensity: 0.5,
        side: T.DoubleSide,
      }),
    );
  // a snapped piece of bar: 2 x 3 raised squares on a slab, broken off raggedly at the top
  const bar = () =>
    once('bar', () => {
      const S = 0.078,
        gap = 0.01,
        cols = 2,
        rows = 3,
        W = cols * S + (cols + 1) * gap,
        Hh = rows * S + (rows + 1) * gap,
        th = 0.018;
      const sq = new T.Shape(),
        r = 0.006,
        a = S - 2 * r;
      sq.moveTo(-S / 2 + r, -S / 2);
      sq.lineTo(S / 2 - r, -S / 2);
      sq.quadraticCurveTo(S / 2, -S / 2, S / 2, -S / 2 + r);
      sq.lineTo(S / 2, S / 2 - r);
      sq.quadraticCurveTo(S / 2, S / 2, S / 2 - r, S / 2);
      sq.lineTo(-S / 2 + r, S / 2);
      sq.quadraticCurveTo(-S / 2, S / 2, -S / 2, S / 2 - r);
      sq.lineTo(-S / 2, -S / 2 + r);
      sq.quadraticCurveTo(-S / 2, -S / 2, -S / 2 + r, -S / 2);
      const pillow = new T.ExtrudeGeometry(sq, {
        depth: 0.006,
        bevelEnabled: true,
        bevelThickness: 0.011,
        bevelSize: 0.011,
        bevelSegments: 3,
        curveSegments: 3,
      });
      const L = [];
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const g = pillow.clone();
          g.translate(-W / 2 + gap + S / 2 + i * (S + gap), gap + S / 2 + j * (S + gap), th);
          L.push(g);
        }
      // the slab, its top edge snapped off unevenly through a fourth row of squares
      const top = Hh + S * 0.55,
        sl = new T.Shape();
      sl.moveTo(-W / 2, 0);
      sl.lineTo(W / 2, 0);
      sl.lineTo(W / 2, top + rr(-0.01, 0.01));
      const n = 9;
      for (let k = 1; k < n; k++) sl.lineTo(W / 2 - (W * k) / n, top + rr(-0.022, 0.02));
      sl.lineTo(-W / 2, top + rr(-0.01, 0.01));
      sl.closePath();
      const slab = new T.ExtrudeGeometry(sl, {
        depth: th,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 1,
      });
      const half = pillow.clone();
      half.scale(1, 0.45, 1);
      for (let i = 0; i < cols; i++) {
        const g = half.clone();
        g.translate(-W / 2 + gap + S / 2 + i * (S + gap), gap + S * 0.25 + rows * (S + gap), th);
        L.push(g);
      }
      const body = mergeParts([slab, ...L]);
      body.translate(0, 0, -th);
      body.rotateZ(0.2);
      body.translate(0, -0.055, 0);
      return { parts: [[body, chocoMat()]] };
    });
  const chunk = () =>
    once('chunk' + Math.floor(rnd() * 3), () => {
      const g = new T.IcosahedronGeometry(0.042, 2);
      const p = g.attributes.position;
      const k = [rr(0.85, 1.25), rr(0.6, 0.8), rr(0.85, 1.15)],
        cut = [rr(0.026, 0.036), rr(0.016, 0.022), rr(0.024, 0.032)];
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i) * k[0],
          y = p.getY(i) * k[1],
          z = p.getZ(i) * k[2];
        x = Math.max(-cut[0], Math.min(cut[0] * 1.1, x));
        y = Math.max(-cut[1], Math.min(cut[1], y));
        z = Math.max(-cut[2], Math.min(cut[2], z));
        p.setXYZ(i, x, y, z);
      }
      const ng = mergeParts([g]);
      ng.computeVertexNormals();
      ng.rotateY(rnd() * 6);
      ng.rotateZ(rr(-0.4, 0.4));
      ng.translate(0, 0.012, 0);
      return { parts: [[ng, rnd() < 0.6 ? chocoMat() : snapMat()]] };
    });
  // a thin curled shaving
  const curl = () =>
    once('curl' + Math.floor(rnd() * 3), () => {
      const N = 48,
        turns = rr(1.4, 2.1),
        w = rr(0.03, 0.04),
        P = [],
        I = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          a = t * turns * Math.PI * 2,
          r = 0.03 * (1 - t * 0.5),
          x = Math.cos(a) * r,
          y = Math.sin(a) * r,
          sk = t * 0.018;
        for (const s of [-1, 1]) P.push(x, y + 0.03, (s * w) / 2 + sk);
      }
      for (let i = 0; i < N; i++) {
        const a = i * 2;
        I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      g.rotateZ(Math.PI / 2);
      g.rotateY(rnd() * 6);
      g.translate(0, 0.0, 0);
      return { parts: [[g, milkMat()]] };
    });
  function mergeParts(list) {
    const P = [],
      Nn = [],
      U = [];
    for (const g0 of list) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      P.push(...g.attributes.position.array);
      Nn.push(...g.attributes.normal.array);
      if (g.attributes.uv) U.push(...g.attributes.uv.array);
      else for (let i = 0; i < g.attributes.position.count; i++) U.push(0, 0);
    }
    const r = new T.BufferGeometry();
    r.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    r.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
    r.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    return r;
  }
  const K = { strawberry, halfBerry, kiwi, orange, blueberry, bar, chunk, curl };
  // put a real topping on a vertex of the squishy; parts share the vertex so they sink and tilt together
  return function (sq, vi, kind, o = {}) {
    const def = K[kind]();
    const k = o.k ?? 1.6;
    for (const [geo, mat] of def.parts)
      deco(sq, geo, null, null, { vi, orient: true, off: o.off ?? 0, spin: o.spin ?? rnd() * 6.3, s: [k, k, k], mat });
  };
})();
const topBlock = () =>
  star(
    planes(
      [
        [1, 0, 0, 0.8],
        [-1, 0, 0, 0.8],
        [0, 1, 0, 0.38],
        [0, -1, 0, 0.38],
        [0, 0, 1, 0.55],
        [0, 0, -1, 0.55],
      ],
      10,
    ),
  );
const butterColor = (p, n) => (n.y > 0.5 ? '#fde89c' : '#f8d676');
// a topping on a vertex: geometry, colour, sunk a little into the butter
function stick(sq, vi, kind, col, o = {}) {
  const k = o.k ?? 1.6;
  deco(sq, TOP[kind](), col, null, {
    vi,
    orient: true,
    off: o.off ?? 0,
    spin: o.spin ?? Math.random() * 6.3,
    r: o.r ?? 0.35,
    cc: o.cc ?? 0.6,
    s: [k, k, k],
  });
}

export { RT, butterColor, mergeG, starGeo, stick, topBlock, topSpots };
