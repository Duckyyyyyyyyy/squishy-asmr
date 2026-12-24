import * as T from '../lib/three.js';

/* ---------- geometry helpers ---------- */
function merge(g) {
  const p = g.attributes.position.array,
    n = p.length / 3,
    src = g.index ? g.index.array : null;
  const map = new Map(),
    out = [],
    remap = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2];
    const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
    let j = map.get(k);
    if (j === undefined) {
      j = out.length / 3;
      map.set(k, j);
      out.push(x, y, z);
    }
    remap[i] = j;
  }
  const idx = [],
    m = src ? src.length : n;
  for (let t = 0; t < m; t += 3) {
    const a = remap[src ? src[t] : t],
      b = remap[src ? src[t + 1] : t + 1],
      c = remap[src ? src[t + 2] : t + 2];
    if (a !== b && b !== c && a !== c) idx.push(a, b, c);
  }
  const r = new T.BufferGeometry();
  r.setAttribute('position', new T.Float32BufferAttribute(out, 3));
  r.setIndex(idx);
  return r;
}
function star(fn, detail = 26) {
  const g = merge(new T.IcosahedronGeometry(1, detail));
  const p = g.attributes.position.array,
    v = new T.Vector3();
  for (let i = 0; i < p.length; i += 3) {
    v.set(p[i], p[i + 1], p[i + 2]).normalize();
    const r = fn(v);
    p[i] = v.x * r;
    p[i + 1] = v.y * r;
    p[i + 2] = v.z * r;
  }
  return g;
}
const planes = (list, pw) => {
  const L = list.map(([x, y, z, o]) => {
    const l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l, o];
  });
  return (d) => {
    let s = 0;
    for (const [x, y, z, o] of L) {
      const t = (x * d.x + y * d.y + z * d.z) / o;
      if (t > 0) s += t ** pw;
    }
    return s ** (-1 / pw);
  };
};
const sellip = (a, b, c, pw) => (d) => (Math.abs(d.x / a) ** pw + Math.abs(d.y / b) ** pw + Math.abs(d.z / c) ** pw) ** (-1 / pw);
function rayEll(d, c, a) {
  const dx = d.x / a[0],
    dy = d.y / a[1],
    dz = d.z / a[2],
    cx = c[0] / a[0],
    cy = c[1] / a[1],
    cz = c[2] / a[2];
  const A = dx * dx + dy * dy + dz * dz,
    B = dx * cx + dy * cy + dz * cz,
    K = cx * cx + cy * cy + cz * cz - 1,
    D = B * B - A * K;
  return D < 0 ? 0 : Math.max(0, (B + Math.sqrt(D)) / A);
}
const blobs = (list, k) => (d) => {
  let s = 0;
  for (const [c, a] of list) s += rayEll(d, c, a) ** k;
  return s ** (1 / k);
};
function nearest(rest, x, y, z) {
  let b = 0,
    bd = 1e9;
  for (let i = 0; i < rest.length; i += 3) {
    const d = (rest[i] - x) ** 2 + (rest[i + 1] - y) ** 2 + (rest[i + 2] - z) ** 2;
    if (d < bd) {
      bd = d;
      b = i / 3;
    }
  }
  return b;
}
// push vertices along their normals inside round spots; returns per-vertex spot weight
function spots(g, list, sign) {
  const p = g.attributes.position.array,
    n = g.attributes.normal.array,
    N = p.length / 3,
    w = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const i3 = i * 3;
    for (const s of list) {
      if (s.ny !== undefined && n[i3 + 1] < s.ny) continue;
      const dx = (p[i3] - s.x) * (s.sx || 1),
        dy = s.y === undefined ? 0 : p[i3 + 1] - s.y,
        dz = p[i3 + 2] - s.z;
      const q = 1 - (dx * dx + dy * dy + dz * dz) / (s.r * s.r);
      if (q > 0) {
        w[i] = Math.max(w[i], Math.min(1, q * 4));
        const h = sign * s.h * Math.sqrt(q);
        p[i3] += n[i3] * h;
        p[i3 + 1] += n[i3 + 1] * h;
        p[i3 + 2] += n[i3 + 2] * h;
      }
    }
  }
  return w;
}

export { blobs, merge, nearest, planes, sellip, spots, star };
