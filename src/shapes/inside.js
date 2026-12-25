// See-through toys with things sealed inside them (stars, bubbles): which points are inside rather than on the skin.
// Looks at the toy as slices around its upright axis; a point well short of the clear skin in its slice is inside.
// Also moves the triangles of what is inside to the front of the clear part, so the skin is drawn over them.
/** @param {any} g @param {{ name: string, v0: number, v1: number, i0: number, n: number }[]} parts */
export function sealedInside(g, parts) {
  const p = g.attributes.position.array;
  const N = p.length / 3;
  const ROUND = 40;
  const HIGH = 36;
  let lo = 1e9;
  let hi = -1e9;
  for (let i = 0; i < N; i++) {
    lo = Math.min(lo, p[i * 3 + 1]);
    hi = Math.max(hi, p[i * 3 + 1]);
  }
  const far = new Float32Array(ROUND * HIGH);
  const slice = (i) => {
    const a = Math.floor(((Math.atan2(p[i * 3 + 2], p[i * 3]) + Math.PI) / (2 * Math.PI)) * ROUND) % ROUND;
    return Math.min(HIGH - 1, Math.floor(((p[i * 3 + 1] - lo) / (hi - lo)) * HIGH)) * ROUND + a;
  };
  const out = (i) => Math.hypot(p[i * 3], p[i * 3 + 2]);
  const clear = parts.find((q) => q.name === 'clear');
  for (let i = clear.v0; i < clear.v1; i++) far[slice(i)] = Math.max(far[slice(i)], out(i));
  const inside = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (far[slice(i)] > 0 && out(i) < far[slice(i)] * 0.8 - 0.015) inside[i] = 1;
  // a whole piece is either in or out: things that touch each other vote together
  const home = Int32Array.from({ length: N }, (_, i) => i);
  const root = (i) => {
    while (home[i] !== i) i = home[i] = home[home[i]];
    return i;
  };
  const ix = g.index.array;
  const seen = new Map();
  for (let i = 0; i < N; i++) {
    const k = `${Math.round(p[i * 3] * 5e3)},${Math.round(p[i * 3 + 1] * 5e3)},${Math.round(p[i * 3 + 2] * 5e3)}`;
    if (seen.has(k)) home[root(i)] = root(seen.get(k));
    else seen.set(k, i);
  }
  for (let t = 0; t < ix.length; t += 3) {
    home[root(ix[t])] = root(ix[t + 1]);
    home[root(ix[t + 1])] = root(ix[t + 2]);
  }
  const votes = new Map();
  for (let i = 0; i < N; i++) {
    const v = votes.get(root(i)) || [0, 0];
    v[inside[i]]++;
    votes.set(root(i), v);
  }
  for (let i = 0; i < N; i++) {
    const [no, yes] = votes.get(root(i));
    inside[i] = yes > no ? 1 : 0;
  }
  const part = Array.from(ix.slice(clear.i0, clear.i0 + clear.n));
  const first = [];
  const last = [];
  for (let t = 0; t < part.length; t += 3) (inside[part[t]] ? first : last).push(part[t], part[t + 1], part[t + 2]);
  const order = ix.slice();
  order.set(first.concat(last), clear.i0);
  g.index.array = order;
  return inside;
}
