// Stacked toys: a crepe cake, a burger. Each layer is its own slab, held to the ones above and below only by
// friction, so a squeeze from the side pushes some out further than others and they slide back late.
import { hash } from '../lib/util.js';

const REACH = 0.3; // how far up and down a push is felt

export class Layers {
  /** @param {any} sq @param {number[]} cuts where one layer ends and the next begins, as parts of the height */
  constructor(sq, cuts) {
    const { rest, N } = sq;
    let lo = 1e9;
    let hi = -1e9;
    for (let i = 1; i < N * 3; i += 3) {
      lo = Math.min(lo, rest[i]);
      hi = Math.max(hi, rest[i]);
    }
    const edge = cuts.map((c) => lo + c * (hi - lo));
    this.n = edge.length + 1;
    this.of = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      let k = 0;
      while (k < edge.length && rest[i * 3 + 1] > edge[k]) k++;
      this.of[i] = k;
    }
    this.mid = Array.from({ length: this.n }, (_, k) => ((edge[k - 1] ?? lo) + (edge[k] ?? hi)) / 2);
    this.x = new Float32Array(this.n * 2);
    this.v = new Float32Array(this.n * 2);
    // which way each one tends to slip when it is pressed flat
    this.slip = this.mid.map((_, k) => {
      const a = hash(k * 3.7, 1.3, 9.1) * Math.PI * 2;
      return [Math.cos(a), Math.sin(a)];
    });
  }
  reset() {
    this.x.fill(0);
    this.v.fill(0);
  }
  step(dt, presses) {
    const { x, v, mid, slip, n } = this;
    let moving = 0;
    for (let k = 0; k < n; k++) {
      let tx = 0;
      let tz = 0;
      for (const p of presses) {
        const near = Math.exp(-(((mid[k] - p.ay) / REACH) ** 2));
        const side = p.mode === 'stretch' ? 0.45 : 0.55;
        tx += p.tx * near * side;
        tz += p.tz * near * side;
        const down = Math.abs(p.ty) * (p.mode === 'stretch' ? 0.15 : 0.32);
        tx += slip[k][0] * down;
        tz += slip[k][1] * down;
      }
      const hold = k === 0 ? 0.15 : 1; // the bottom one sits on the table
      const stiff = presses.length ? 90 : 26 + 5 * (k % 3); // slow to come home, and not all at once
      const damp = presses.length ? 15 : 6.5;
      for (let c = 0; c < 2; c++) {
        const i = k * 2 + c;
        const rub = 60 * ((x[i - 2] ?? 0) + (x[i + 2] ?? x[i]) - 2 * x[i]);
        v[i] += (((c ? tz : tx) * hold - x[i]) * stiff + rub * 0.35 - v[i] * damp) * dt;
      }
    }
    for (let i = 0; i < n * 2; i++) {
      x[i] += v[i] * dt;
      moving = Math.max(moving, Math.abs(v[i]));
    }
    return moving;
  }
  apply(pos) {
    const { of, x } = this;
    for (let i = 0; i < of.length; i++) {
      pos[i * 3] += x[of[i] * 2];
      pos[i * 3 + 2] += x[of[i] * 2 + 1];
    }
  }
}
