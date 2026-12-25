// join points that sit in the same place, so seams are not lit as edges
function weldNormals(g) {
  const w = g.userData.weld,
    n = g.attributes.normal.array,
    acc = new Float32Array(n.length);
  for (let i = 0; i < w.length; i++) {
    const a = w[i] * 3,
      b = i * 3;
    acc[a] += n[b];
    acc[a + 1] += n[b + 1];
    acc[a + 2] += n[b + 2];
  }
  for (let i = 0; i < w.length; i++) {
    const a = w[i] * 3,
      b = i * 3,
      l = Math.hypot(acc[a], acc[a + 1], acc[a + 2]) || 1;
    n[b] = acc[a] / l;
    n[b + 1] = acc[a + 1] / l;
    n[b + 2] = acc[a + 2] / l;
  }
}
// A few points sit where the surface folds back on itself, so the ways they face cancel out and they would be drawn black.
// They take the facing of the points around them.
function mendNormals(g) {
  const n = g.attributes.normal.array;
  const ix = g.index?.array;
  if (!ix) return;
  const lost = new Set();
  for (let i = 0; i < n.length / 3; i++) if (!(Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) > 0.5)) lost.add(i);
  for (let pass = 0; pass < 4 && lost.size; pass++) {
    const sum = new Map();
    for (let t = 0; t < ix.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const i = ix[t + k];
        if (!lost.has(i)) continue;
        const s = sum.get(i) || [0, 0, 0];
        for (const j of [ix[t + ((k + 1) % 3)], ix[t + ((k + 2) % 3)]])
          if (!lost.has(j)) for (let c = 0; c < 3; c++) s[c] += n[j * 3 + c];
        sum.set(i, s);
      }
    for (const [i, s] of sum) {
      const l = Math.hypot(...s);
      if (l < 0.1) continue;
      for (let c = 0; c < 3; c++) n[i * 3 + c] = s[c] / l;
      lost.delete(i);
    }
  }
  for (const i of lost) n[i * 3 + 1] = 1;
}
// Which way each point swells. Averaging over the neighbourhood makes glasses, lashes and pockets ride
// along with the body under them instead of puffing up on their own.
function bodyNormals(rest, rn, h = 0.11) {
  const cells = new Map(),
    N = rest.length / 3,
    key = (a, b, c) => (a + 64) * 16384 + (b + 64) * 128 + c + 64,
    q = (i) => Math.floor(rest[i] / h);
  for (let i = 0; i < N * 3; i += 3) {
    const k = key(q(i), q(i + 1), q(i + 2));
    let c = cells.get(k);
    if (!c) cells.set(k, (c = [0, 0, 0, 0]));
    c[0] += rn[i];
    c[1] += rn[i + 1];
    c[2] += rn[i + 2];
    c[3]++;
  }
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i += 3) {
    let x = 0,
      y = 0,
      z = 0,
      n = 0;
    const a = q(i),
      b = q(i + 1),
      c = q(i + 2);
    for (let u = -1; u < 2; u++)
      for (let v = -1; v < 2; v++)
        for (let w = -1; w < 2; w++) {
          const e = cells.get(key(a + u, b + v, c + w));
          if (!e) continue;
          const g = Math.exp(
            -((rest[i] / h - a - u - 0.5) ** 2 + (rest[i + 1] / h - b - v - 0.5) ** 2 + (rest[i + 2] / h - c - w - 0.5) ** 2),
          );
          x += e[0] * g;
          y += e[1] * g;
          z += e[2] * g;
          n += e[3] * g;
        }
    const l = Math.max(Math.hypot(x, y, z), n * 0.3) || 1;
    out[i] = x / l;
    out[i + 1] = y / l;
    out[i + 2] = z / l;
  }
  return out;
}

export { bodyNormals, weldNormals, mendNormals };
