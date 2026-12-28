// Fish in a bag of water: each one drifts about its spot with a wagging tail, and darts when the bag is squeezed.
export class Swim {
  /**
   * @param {any} sq
   * @param {{ tall: number, fish: { at: number[], size: number, to: number }[] }} def places in millimetres from the
   *   middle of a toy this tall; 'to' is the side it faces (-1 left, 1 right)
   */
  constructor(sq, { tall, fish }) {
    const { g, rest } = sq;
    const { v0, v1, i0, n } = sq.def.parts.find((p) => p.name === 'top');
    g.computeBoundingBox();
    const mid = g.boundingBox.min.clone().add(g.boundingBox.max).multiplyScalar(0.5);
    const mm = (g.boundingBox.max.y - g.boundingBox.min.y) / tall;
    this.mm = mm;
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
    this.fish = fish.map(({ at, size, to }, k) => {
      const c = [mid.x + at[0] * mm, mid.y + at[1] * mm, mid.z + at[2] * mm];
      const s = size * mm;
      const v = [];
      // its body, fins, tail and eyes: every bit whose middle is where the fish is
      for (const list of sets.values()) {
        const m = [0, 1, 2].map((e) => list.reduce((a, i) => a + rest[i * 3 + e], 0) / list.length - c[e]);
        const back = (-to * m[0]) / s;
        if (back > -9 && back < 21 && Math.abs(m[1]) < 9 * s && Math.abs(m[2]) < 8 * s) v.push(...list);
      }
      const tail = v.map((i) => Math.max(0, (-to * (rest[i * 3] - c[0])) / s + 4) / 28);
      return { v, tail, s, to, ph: k * 2.1, x: 0, y: 0 };
    });
    this.t = 0;
    this.hurry = 0;
  }
  reset() {
    this.hurry = 0;
  }
  step(dt, presses) {
    this.hurry += ((presses.length ? 1 : 0) - this.hurry) * Math.min(1, dt * (presses.length ? 9 : 1.2));
    const fast = 1 + 2.2 * this.hurry;
    this.t += dt;
    for (const f of this.fish) {
      f.ph += dt * fast;
      f.x = f.to * Math.sin(f.ph * 0.8) * 4.2 * this.mm;
      f.y = Math.sin(f.ph * 1.27 + 1) * 2.6 * this.mm;
    }
    return 1; // never quite still
  }
  apply(pos) {
    for (const f of this.fish) {
      const wag = f.s * (3.4 + 2.5 * this.hurry);
      for (let k = 0; k < f.v.length; k++) {
        const i = f.v[k] * 3;
        const u = f.tail[k];
        pos[i] += f.x;
        pos[i + 1] += f.y;
        pos[i + 2] += wag * u * u * Math.sin(f.ph * 5.5 - u * 2.4);
      }
    }
  }
}
