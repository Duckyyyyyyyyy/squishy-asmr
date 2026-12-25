// The chewy pearls in a see-through cup: poke one through the wall and it pops, then the cup slowly fills up again.
const BACK = 7; // seconds until a new one grows

export class Pearls {
  constructor(sq) {
    const { g, rest, inside } = sq;
    const { v0, v1, i0, n } = sq.def.parts.find((p) => p.name === 'top');
    const home = Int32Array.from({ length: v1 - v0 }, (_, i) => i);
    const root = (i) => {
      while (home[i] !== i) i = home[i] = home[home[i]];
      return i;
    };
    const ix = g.index.array;
    for (let t = i0; t < i0 + n; t += 3) {
      home[root(ix[t] - v0)] = root(ix[t + 1] - v0);
      home[root(ix[t + 1] - v0)] = root(ix[t + 2] - v0);
    }
    const sets = new Map();
    for (let i = 0; i < v1 - v0; i++) {
      const r = root(i);
      if (!sets.has(r)) sets.set(r, []);
      sets.get(r).push(i + v0);
    }
    /** @type {{ v: number[], at: number[], r: number, s: number, wait: number }[]} */
    this.all = [];
    for (const v of sets.values()) {
      if (!inside[v[0]]) continue;
      const at = [0, 1, 2].map((c) => v.reduce((a, i) => a + rest[i * 3 + c], 0) / v.length);
      const far = v.map((i) => Math.hypot(...at.map((a, c) => rest[i * 3 + c] - a)));
      const r = Math.max(...far);
      if (Math.min(...far) > r * 0.8 && r < 0.2) this.all.push({ v, at, r, s: 1, wait: 0 });
    }
  }
  reset() {
    for (const p of this.all) {
      p.s = 1;
      p.wait = 0;
    }
  }
  // the first one the finger meets, going straight in
  hit(f) {
    let best = null;
    let near = 0.5;
    for (const p of this.all) {
      if (p.wait || p.s < 0.6) continue;
      const x = p.at[0] - f.ax;
      const y = p.at[1] - f.ay;
      const z = p.at[2] - f.az;
      const deep = x * f.dir.x + y * f.dir.y + z * f.dir.z;
      const off = Math.sqrt(Math.max(0, x * x + y * y + z * z - deep * deep));
      if (deep > 0 && deep < near && off < p.r * 1.5) {
        near = deep;
        best = p;
      }
    }
    if (best) best.wait = BACK;
    return best;
  }
  step(dt) {
    let busy = 0;
    for (const p of this.all) {
      if (p.wait > 0) {
        p.wait -= dt;
        // it swells for an instant, then it is gone
        p.s = p.wait > BACK - 0.05 ? p.s + 5 * dt : Math.max(0, p.s - 14 * dt);
        if (p.wait <= 0) p.wait = 0;
        busy = 1;
      } else if (p.s < 1) {
        p.s = Math.min(1, p.s + 1.6 * dt);
        busy = 1;
      }
    }
    return busy;
  }
  apply(pos) {
    for (const p of this.all) {
      if (p.s === 1) continue;
      let x = 0;
      let y = 0;
      let z = 0;
      for (const i of p.v) {
        x += pos[i * 3];
        y += pos[i * 3 + 1];
        z += pos[i * 3 + 2];
      }
      x /= p.v.length;
      y /= p.v.length;
      z /= p.v.length;
      for (const i of p.v) {
        pos[i * 3] = x + (pos[i * 3] - x) * p.s;
        pos[i * 3 + 1] = y + (pos[i * 3 + 1] - y) * p.s;
        pos[i * 3 + 2] = z + (pos[i * 3 + 2] - z) * p.s;
      }
    }
  }
}
