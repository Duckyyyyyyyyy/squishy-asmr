/* ---------- sound ---------- */
// Every sound is a short one-shot, rendered once into a buffer when sound starts and then
// played at a volume and pitch that follow how fast and how deep you press.
// Nothing loops, so a finger that rests still is silent.
const DSP = (() => {
  const TAU = Math.PI * 2;
  const rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // RBJ biquad; the cutoff may sweep from f0 to f1 over the buffer
  function filt(x, sr, type, f0, q, f1 = f0, from = 0, to = x.length) {
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      a1 = 0,
      a2 = 0,
      x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0,
      f = f0;
    const n = to - from,
      r = Math.pow(f1 / f0, 1 / Math.max(1, n));
    for (let i = from; i < to; i++) {
      if (((i - from) & 15) === 0) {
        const w = (TAU * Math.min(f, sr * 0.45)) / sr,
          cs = Math.cos(w),
          al = Math.sin(w) / (2 * q),
          a0 = 1 + al;
        if (type === 'lp') {
          b0 = (1 - cs) / 2;
          b1 = 1 - cs;
          b2 = b0;
        } else if (type === 'hp') {
          b0 = (1 + cs) / 2;
          b1 = -(1 + cs);
          b2 = b0;
        } else {
          b0 = al;
          b1 = 0;
          b2 = -al;
        }
        b0 /= a0;
        b1 /= a0;
        b2 /= a0;
        a1 = (-2 * cs) / a0;
        a2 = (1 - al) / a0;
      }
      const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x[i];
      y2 = y1;
      y1 = y;
      x[i] = y;
      f *= r;
    }
    return x;
  }
  // a closing air bubble in a liquid (van den Doel's model): a sine that rises in pitch and dies away.
  // visc > 1 damps it harder, which is what makes it sound thick and slimy rather than watery.
  function bubble(o, sr, t0, f0, amp, xi = 0.1, visc = 1) {
    const d = (0.0433 * f0 + 0.0072 * Math.pow(f0 / 3, 1.5)) * visc,
      s = xi * d,
      i0 = Math.floor(t0 * sr),
      n = Math.min(o.length - i0, Math.ceil((6.9 / d) * sr)),
      k = Math.exp(-d / sr);
    let ph = 0,
      e = amp;
    for (let i = 0; i < n; i++) {
      ph += (TAU * f0 * (1 + (s * i) / sr)) / sr;
      o[i0 + i] += e * Math.sin(ph);
      e *= k;
    }
  }
  // a damped sine: the ring of a thin shell, a thump, a creak
  function mode(o, sr, t0, f, tau, amp, f1 = f) {
    const i0 = Math.floor(t0 * sr),
      n = Math.min(o.length - i0, Math.ceil(tau * 6.9 * sr)),
      k = Math.exp(-1 / (tau * sr)),
      r = Math.pow(f1 / f, 1 / n);
    let ph = 0,
      e = amp,
      ff = f;
    for (let i = 0; i < n; i++) {
      ph += (TAU * ff) / sr;
      ff *= r;
      o[i0 + i] += e * Math.sin(ph);
      e *= k;
    }
  }
  // a tiny band-limited tick: one cell of foam, one fibre of paper, one grain of snow
  function tick(o, sr, t0, dur, amp, type, fc, q, R) {
    const i0 = Math.floor(t0 * sr),
      n = Math.min(o.length - i0, Math.max(4, Math.ceil(dur * sr))),
      g = new Float32Array(n + Math.ceil(0.004 * sr));
    for (let i = 0; i < n; i++) g[i] = (R() * 2 - 1) * Math.exp((-5 * i) / n);
    filt(g, sr, type, fc, q);
    for (let i = 0; i < g.length && i0 + i < o.length; i++) o[i0 + i] += g[i] * amp;
  }
  // a short wet low "schlp": brown noise through a resonant band that slides down, like a mouth shape
  function slosh(o, sr, t0, dur, amp, fA, fB, q, R) {
    const i0 = Math.floor(t0 * sr),
      n = Math.min(o.length - i0, Math.ceil(dur * sr)),
      g = new Float32Array(n);
    let l = 0;
    for (let i = 0; i < n; i++) {
      l = (l + 0.06 * (R() * 2 - 1)) * 0.985;
      const t = i / n;
      g[i] = l * Math.min(1, i / (0.004 * sr)) * (1 - t) * (1 - t);
    }
    filt(g, sr, 'bp', fA, q, fB);
    filt(g, sr, 'lp', 1600, 0.7);
    for (let i = 0; i < n; i++) o[i0 + i] += g[i] * amp * 6;
  }
  function finish(o, sr, peak = 0.9) {
    let m = 0;
    for (let i = 0; i < o.length; i++) {
      const a = Math.abs(o[i]);
      if (a > m) m = a;
    }
    const g = m > 0 ? peak / m : 0,
      f = Math.min(o.length, Math.ceil(0.006 * sr));
    for (let i = 0; i < o.length; i++) o[i] *= g;
    for (let i = 0; i < f; i++) o[o.length - 1 - i] *= i / f;
    // trim trailing near-silence
    let e = o.length;
    while (e > 64 && Math.abs(o[e - 1]) < 1e-4) e--;
    return o.subarray(0, e);
  }
  const lu = (R, a, b) => a * Math.pow(b / a, R()),
    U = (R, a, b) => a + R() * (b - a);
  // ---- the sound recipes; each returns one variation ----
  const make = {
    // wet slime / taba jelly squelch
    squelch(sr, R, p) {
      const dur = U(R, p.dur * 0.75, p.dur * 1.25),
        o = new Float32Array(Math.ceil((dur + 0.12) * sr));
      if (p.body) slosh(o, sr, 0, dur * 1.1, p.body, p.bf * U(R, 1.3, 1.8), p.bf * U(R, 0.45, 0.6), U(R, 2, 3.5), R);
      const n = Math.round(p.n * U(R, 0.7, 1.3));
      for (let i = 0; i < n; i++)
        bubble(o, sr, dur * Math.pow(R(), 1.5), lu(R, p.lo, p.hi), 0.25 + 0.75 * R() * R(), U(R, p.xi * 0.6, p.xi * 1.4), p.visc);
      if (p.tail) bubble(o, sr, dur * U(R, 0.7, 1), lu(R, p.lo, p.lo * 2), 0.9, 0.6, p.visc * 0.8);
      filt(o, sr, 'lp', p.lp || 4200, 0.7);
      filt(o, sr, 'hp', 70, 0.7);
      return finish(o, sr);
    },
    // Pressing into something solid and tacky: dough, mochi, fruit. Air and skin rubbing, with small sticky slips in it.
    // Only noise in here: a clear note, even a short one, is what the ear takes for a bubble.
    knead(sr, R, p) {
      const dur = U(R, p.dur * 0.8, p.dur * 1.25),
        o = new Float32Array(Math.ceil((dur + 0.05) * sr)),
        n0 = Math.floor(dur * sr);
      for (let i = 0; i < n0; i++) {
        const t = i / n0;
        o[i] = (R() * 2 - 1) * Math.min(1, t * 9) * Math.pow(1 - t, 1.5);
      }
      const f = lu(R, p.bf * 0.8, p.bf * 1.25);
      filt(o, sr, 'bp', f * 1.25, 0.45, f * 0.75);
      let m = 0;
      for (let i = 0; i < n0; i++) m = Math.max(m, Math.abs(o[i]));
      for (let i = 0; i < n0; i++) o[i] *= p.body / m;
      // it sticks, slips, sticks again: little groups of clicks
      const groups = 2 + Math.floor(R() * 3);
      const at = Array.from({ length: groups }, () => dur * Math.pow(R(), 1.2) * 0.9);
      const n = Math.round(p.n * U(R, 0.7, 1.3));
      for (let i = 0; i < n; i++)
        tick(
          o,
          sr,
          at[i % groups] + 0.022 * R(),
          U(R, 0.0006, 0.0026),
          (0.12 + Math.pow(R(), 2.5)) * 2.2,
          'bp',
          lu(R, p.lo, p.hi),
          0.9,
          R,
        );
      filt(o, sr, 'lp', p.lp || 5000, 0.7);
      filt(o, sr, 'hp', 90, 0.7);
      return finish(o, sr, 0.85);
    },
    // a tacky skin coming off a finger: a run of clicks that gets quicker, then lets go
    unstick(sr, R, p) {
      const dur = U(R, 0.05, 0.12) * (p.slow || 1),
        o = new Float32Array(Math.ceil((dur + 0.05) * sr)),
        n = 6 + Math.floor(R() * 7);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.6 * R()) / n;
        tick(
          o,
          sr,
          dur * (1 - Math.pow(1 - u, 1.7)),
          U(R, 0.0004, 0.0016),
          (0.2 + 0.8 * u) * (0.35 + R()),
          'bp',
          lu(R, p.lo || 1300, p.hi || 4500),
          1,
          R,
        );
      }
      for (let i = 0; i < 4; i++) tick(o, sr, dur + 0.004 * R(), 0.004, 0.9, 'bp', lu(R, 700, 1900), 0.6, R);
      filt(o, sr, 'lp', 6500, 0.7);
      return finish(o, sr, 0.85);
    },
    // sticky surface letting go of a finger: a small suction pop
    suck(sr, R, p) {
      const o = new Float32Array(Math.ceil(0.09 * sr));
      tick(o, sr, 0, 0.0012, 0.35, 'hp', 2200, 0.7, R);
      bubble(o, sr, 0.0008, lu(R, p.lo || 450, p.hi || 900), 1, U(R, 0.5, 0.9), p.visc || 1.6);
      if (R() < 0.6) bubble(o, sr, U(R, 0.012, 0.03), lu(R, 900, 1600), 0.35, 0.3, 2.2);
      filt(o, sr, 'lp', 5000, 0.7);
      return finish(o, sr);
    },
    // tacky silicone peeling off: a little run of sticky clicks ending in a pop
    peel(sr, R, p) {
      const dur = U(R, 0.04, 0.12),
        o = new Float32Array(Math.ceil((dur + 0.08) * sr)),
        n = 3 + Math.floor(R() * 7);
      for (let i = 0; i < n; i++) {
        const t = dur * Math.pow(R(), 0.7);
        tick(o, sr, t, U(R, 0.0004, 0.0012), 0.2 + 0.8 * R() * R(), 'bp', lu(R, 1500, 4200), 1.4, R);
        if (R() < 0.5) bubble(o, sr, t, lu(R, 900, 2200), 0.3 * R(), 0.3, 2.5);
      }
      bubble(o, sr, dur, lu(R, p.lo || 500, p.hi || 1000), 0.8, 0.7, 1.8);
      filt(o, sr, 'lp', 6500, 0.7);
      return finish(o, sr);
    },
    // fingers brushing through grass and tulip leaves: a soft swish of air with many tiny blade and leaf ticks
    rustle(sr, R) {
      const dur = U(R, 0.22, 0.45),
        o = new Float32Array(Math.ceil((dur + 0.05) * sr)),
        n0 = Math.floor(dur * sr),
        sw = new Float32Array(o.length);
      for (let i = 0; i < n0; i++) sw[i] = R() * 2 - 1;
      filt(sw, sr, 'bp', lu(R, 1600, 2400), 0.6, lu(R, 3500, 5500), 0, n0);
      for (let i = 0; i < n0; i++) {
        const t = i / n0;
        o[i] += sw[i] * 0.3 * Math.pow(Math.sin(Math.PI * t), 1.6);
      }
      const n = Math.round(U(R, 45, 95));
      for (let k = 0; k < n; k++) {
        const t = dur * Math.pow(R(), 0.9),
          env = Math.pow(Math.sin((Math.PI * t) / dur), 0.8);
        tick(o, sr, t, U(R, 0.0004, 0.003), (0.08 + Math.pow(R(), 3) * 0.9) * env, 'bp', lu(R, 1400, 7500), U(R, 0.7, 1.8), R);
      }
      filt(o, sr, 'lp', 9000, 0.7);
      return finish(o, sr, 0.8);
    },
    // a cat's purr: about 25 throat pulses a second, louder breathing out than breathing in,
    // each a short noisy burst over a low body thump, kept bright enough to carry on a phone speaker
    purr(sr, R) {
      const ex = U(R, 1.6, 1.9),
        gap = U(R, 0.08, 0.14),
        inh = U(R, 1.1, 1.4),
        dur = ex + gap + inh,
        o = new Float32Array(Math.ceil((dur + 0.06) * sr));
      const phase = (t0, len, rate, amp, br) => {
        let t = t0;
        while (t < t0 + len) {
          const u = (t - t0) / len,
            env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.12)), 0.6) * amp * (0.8 + 0.4 * R());
          const i0 = Math.floor(t * sr),
            n = Math.floor(sr * U(R, 0.018, 0.026));
          for (let i = 0; i < n && i0 + i < o.length; i++) {
            const e = Math.exp(-i / (sr * 0.006)) * (1 - Math.exp(-i / (sr * 0.0015)));
            o[i0 + i] += (R() * 2 - 1) * e * env * br * 3;
          }
          mode(o, sr, t, U(R, 95, 130), 0.012, env * 0.4);
          mode(o, sr, t, U(R, 240, 320), 0.007, env * 0.4);
          mode(o, sr, t, U(R, 480, 640), 0.004, env * 0.3);
          t += 1 / (rate * U(R, 0.95, 1.05));
        }
      };
      phase(0, ex, U(R, 25, 28), 1, 0.8);
      phase(ex + gap, inh, U(R, 21, 24), 0.6, 0.6);
      const lo = Float32Array.from(o),
        hi = Float32Array.from(o);
      filt(lo, sr, 'lp', 1200, 0.7);
      filt(hi, sr, 'bp', 1600, 0.7);
      for (let i = 0; i < o.length; i++) o[i] = lo[i] + hi[i] * 0.8;
      return finish(o, sr, 0.9);
    },
    // crinkly paper wrapper
    crinkle(sr, R) {
      const dur = U(R, 0.06, 0.18),
        o = new Float32Array(Math.ceil((dur + 0.03) * sr)),
        n = 5 + Math.floor(R() * 12);
      for (let i = 0; i < n; i++) {
        const a = Math.pow(R(), 3);
        tick(o, sr, dur * R(), U(R, 0.0003, 0.0025), 0.15 + a, 'bp', lu(R, 2200, 7000), U(R, 0.8, 2), R);
        if (a > 0.4) mode(o, sr, dur * R(), lu(R, 2800, 5200), 0.002, a * 0.25);
      }
      return finish(o, sr, 0.8);
    },
    // dry foam cells collapsing under a finger (slow-rise squishy close to the mic)
    foam(sr, R, p) {
      const dur = U(R, p.dur * 0.8, p.dur * 1.2),
        o = new Float32Array(Math.ceil((dur + 0.05) * sr)),
        n = Math.round(p.n * U(R, 0.7, 1.3));

      for (let i = 0; i < n; i++) {
        const a = Math.pow(R(), 2.5);
        tick(
          o,
          sr,
          dur * Math.pow(R(), 1.3),
          U(R, 0.0004, 0.0018),
          (0.15 + a) * 3,
          'bp',
          lu(R, p.lo || 1200, p.hi || 4000),
          1.1,
          R,
        );
      }
      filt(o, sr, 'lp', p.lp || 5500, 0.7);
      filt(o, sr, 'hp', 60, 0.7);
      return finish(o, sr, 0.85);
    },
    // one sticky crackle: the skin of a squishy unsticking from itself and from your finger,
    // the main sound of close-up squishy videos. 2 to 5 ms, mostly between 1.5 and 6 kHz.
    crackle(sr, R, p) {
      const o = new Float32Array(Math.ceil(0.03 * sr)),
        lo = p.lo || 1500,
        hi = p.hi || 6000;
      tick(o, sr, 0, U(R, 0.0003, 0.0012), 1, 'bp', lu(R, lo, hi), U(R, 1.2, 3), R);
      if (R() < 0.55) mode(o, sr, U(R, 0, 0.0005), lu(R, lo * 1.4, hi), U(R, 0.0012, 0.004), U(R, 0.15, 0.45));
      if (R() < (p.suck || 0.2)) {
        const f = lu(R, 650, 1300);
        mode(o, sr, 0.0005, f, U(R, 0.003, 0.006), U(R, 0.2, 0.4), f * 0.55);
      }
      filt(o, sr, 'hp', 450, 0.7);
      return finish(o, sr, 0.9);
    },
    // a mechanical keyboard 'thock': a dull bottom-out, then the deep ring of the keycap and case.
    // The faint plastic tick stays low so it sounds creamy rather than clacky. 'up' is the softer,
    // higher sound of the key coming back up.
    thock(sr, R, p) {
      const o = new Float32Array(Math.ceil(0.12 * sr)),
        f = U(R, p.f0 * 0.95, p.f0 * 1.05),
        up = p.up ? 1 : 0;
      // the switch bottoming out: a short, sharp click
      tick(o, sr, 0, U(R, 0.0004, 0.0008), up ? 0.45 : 0.75, 'bp', U(R, 3000, 5000), 0.9, R);
      // the keycap's plastic ring, short so it reads as crisp rather than clacky
      mode(o, sr, 0, lu(R, 1600, 2500), U(R, 0.003, 0.005), up ? 0.4 : 0.5);
      // the deep body of the key and case: the 'thock'
      mode(o, sr, 0.0003, f, U(R, 0.01, 0.014) * (up ? 0.6 : 1), 1, f * 0.94);
      mode(o, sr, 0.0003, f * U(R, 2.2, 2.5), U(R, 0.005, 0.007), 0.5);
      if (!up) mode(o, sr, 0.0005, U(R, 150, 180), U(R, 0.014, 0.02), 0.35);
      filt(o, sr, 'lp', 7000, 0.7);
      filt(o, sr, 'hp', 80, 0.7);
      return finish(o, sr, 0.9);
    },
    // a single foam cell, for the slow rise
    fizz(sr, R, p) {
      const o = new Float32Array(Math.ceil(0.02 * sr));
      tick(o, sr, 0, U(R, 0.0003, 0.001), 1, 'bp', lu(R, p.lo || 1500, p.hi || 3800), 1, R);
      return finish(o, sr, 0.8);
    },
    // packed snow or flour: a crunch with a little creak in it
    crunch(sr, R) {
      const dur = U(R, 0.08, 0.2),
        o = new Float32Array(Math.ceil((dur + 0.04) * sr)),
        n = 14 + Math.floor(R() * 24);
      mode(o, sr, 0, U(R, 80, 120), 0.02, 0.15, 60);
      for (let i = 0; i < n; i++) {
        const t = dur * Math.pow(R(), 1.4),
          a = (0.2 + Math.pow(R(), 2)) * 1.6;
        tick(o, sr, t, U(R, 0.002, 0.009), a, 'lp', lu(R, 1400, 3200), 0.8, R);
        if (R() < 0.35) mode(o, sr, t, lu(R, 500, 1100), 0.006, a * 0.3);
      }
      return finish(o, sr);
    },
    // rubber duck reed squeak; 'in' is the softer, lower squeak of air going back in
    squeak(sr, R, p) {
      const dur = U(R, p.dur * 0.8, p.dur * 1.2),
        o = new Float32Array(Math.ceil((dur + 0.05) * sr)),
        f0 = U(R, p.f * 0.95, p.f * 1.05),
        gl = p.glide * U(R, 0.7, 1.3);
      const vib = U(R, 22, 34),
        vd = U(R, 0.01, 0.025);
      let ph = 0,
        l = 0;
      for (let i = 0; i < o.length; i++) {
        const t = i / sr,
          u = Math.min(1, t / dur);
        const f = f0 * (1 + gl * Math.sin(u * Math.PI * 0.5)) * (1 + vd * Math.sin(TAU * vib * t));
        ph += (TAU * f) / sr;
        const env = Math.min(1, t / 0.012) * (t < dur ? 1 : Math.exp(-(t - dur) / 0.012)) * (1 - 0.3 * u);
        let s = 0;
        for (let h = 1; h <= 9; h++) s += Math.sin(ph * h) / Math.pow(h, 1.15);
        l = (l + 0.05 * (R() * 2 - 1)) * 0.99;
        o[i] = env * (s + l * p.air * 3);
      }
      filt(o, sr, 'bp', p.formant || 2600, 0.9);
      filt(o, sr, 'lp', 7000, 0.7);
      return finish(o, sr);
    },
    // jelly wobble: a soft low bloop
    bloop(sr, R) {
      const o = new Float32Array(Math.ceil(0.12 * sr));
      bubble(o, sr, 0, lu(R, 170, 330), 1, U(R, 0.2, 0.45), 1.8);
      mode(o, sr, 0, U(R, 70, 95), 0.03, 0.35);
      filt(o, sr, 'lp', 2500, 0.7);
      return finish(o, sr, 0.8);
    },
    // finger landing: a muted soft thud
    thud(sr, R) {
      const o = new Float32Array(Math.ceil(0.07 * sr));
      mode(o, sr, 0, U(R, 85, 120), 0.018, 1, U(R, 55, 70));
      for (let i = 0; i < 5; i++) tick(o, sr, R() * 0.006, 0.003, 0.3, 'lp', 600, 0.7, R);
      filt(o, sr, 'lp', 900, 0.7);
      return finish(o, sr, 0.7);
    },
    // a thin wax shell cracking
    crack(sr, R) {
      const o = new Float32Array(Math.ceil(0.05 * sr));
      tick(o, sr, 0, 0.0005, 0.8, 'hp', 3000, 0.7, R);
      const n = 3 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) mode(o, sr, R() * 0.002, lu(R, 1800, 7500), U(R, 0.002, 0.012), 0.2 + 0.8 * R());
      return finish(o, sr, 0.85);
    },
    snap(sr, R) {
      const o = new Float32Array(Math.ceil(0.09 * sr));
      tick(o, sr, 0, 0.001, 1, 'hp', 1500, 0.7, R);
      for (let i = 0; i < 5; i++) mode(o, sr, R() * 0.003, lu(R, 700, 2600), U(R, 0.008, 0.03), 0.3 + 0.7 * R());
      for (let i = 0; i < 6; i++) mode(o, sr, 0.004 + R() * 0.02, lu(R, 2500, 7000), U(R, 0.002, 0.008), 0.3 * R());
      return finish(o, sr);
    },
    // One break in a stiff plate: a click, the plate ringing for a moment, and a dull knock from what is under it.
    // 'hi' is how bright it rings, 'len' for how long, 'low' how much knock.
    shard(o, sr, R, t, a, hi, len, low) {
      tick(o, sr, t, U(R, 0.0004, 0.0012), a * 0.9, 'hp', 2200, 0.7, R);
      const n = 4 + Math.floor(R() * 5);
      for (let i = 0; i < n; i++)
        mode(o, sr, t + R() * 0.0015, lu(R, 900, 5200) * hi, U(R, 0.0015, 0.011) * len, a * (0.25 + 0.75 * R()) * 0.55);
      if (low) mode(o, sr, t, U(R, 190, 380), U(R, 0.006, 0.014), a * low, U(R, 130, 180));
    },
    // a hand closing on waxed foam: a run of breaks that comes in bursts, with a dry rub between them
    waxphrase(sr, R) {
      const dur = U(R, 0.4, 0.85),
        o = new Float32Array(Math.ceil((dur + 0.12) * sr));
      let t = 0.004;
      while (t < dur) {
        const u = t / dur,
          loud = Math.pow(R(), 1.7) * (1 - 0.55 * u) + 0.12;
        make.shard(o, sr, R, t, loud, U(R, 0.75, 1.15), U(R, 0.7, 1.5), 0.5 * R());
        // tiny splinters just after a big one
        const m = Math.floor(R() * 5 * loud);
        for (let i = 0; i < m; i++) make.shard(o, sr, R, t + U(R, 0.004, 0.03), loud * 0.3 * R(), U(R, 1.2, 1.9), 0.5, 0);
        t += R() < 0.62 ? U(R, 0.006, 0.026) : U(R, 0.035, 0.11);
      }
      // the plates rubbing
      const rub = new Float32Array(o.length);
      let l = 0;
      for (let i = 0; i < rub.length; i++) {
        const v = i / sr / dur;
        l += (R() * 2 - 1 - l) * 0.5;
        rub[i] = v < 1 ? l * Math.sin(Math.PI * v) * (R() < 0.12 ? 1.6 : 0.5) : 0;
      }
      filt(rub, sr, 'bp', 2600, 0.8, 1700);
      for (let i = 0; i < o.length; i++) o[i] += rub[i] * 0.1;
      filt(o, sr, 'lp', 8200, 0.7);
      return finish(o, sr, 0.9);
    },
    waxcrk(sr, R) {
      const o = new Float32Array(Math.ceil(0.07 * sr));
      make.shard(o, sr, R, 0, 1, U(R, 0.8, 1.4), U(R, 0.6, 1.3), 0.35 * R());
      if (R() < 0.5) make.shard(o, sr, R, U(R, 0.006, 0.022), 0.4, 1.5, 0.6, 0);
      return finish(o, sr, 0.85);
    },
    // chocolate: a clean dry snap with a woody body
    choc(sr, R) {
      const o = new Float32Array(Math.ceil(0.11 * sr));
      make.shard(o, sr, R, 0, 1, U(R, 0.5, 0.7), 1.3, 1);
      mode(o, sr, 0.0006, U(R, 520, 760), 0.012, 0.8);
      make.shard(o, sr, R, U(R, 0.008, 0.02), 0.35, 0.8, 0.8, 0.2);
      filt(o, sr, 'lp', 5200, 0.7);
      return finish(o, sr, 0.9);
    },
    // hard sugar: thin glass, bright and tinkly
    sugar(sr, R) {
      const o = new Float32Array(Math.ceil(0.16 * sr));
      const n = 3 + Math.floor(R() * 5);
      for (let i = 0; i < n; i++)
        make.shard(o, sr, R, i ? U(R, 0.002, 0.07) : 0, i ? 0.5 * R() : 1, U(R, 1.3, 1.9), U(R, 1.2, 2.6), 0);
      for (let i = 0; i < 3; i++) mode(o, sr, R() * 0.02, lu(R, 3800, 8800), U(R, 0.01, 0.03), 0.16 * R());
      return finish(o, sr, 0.8);
    },
    // One break in burnt sugar on custard. The custard under it stops any ring, so it is all noise and gone in about
    // 15 ms: a sharp edge around 2 to 7 kHz, a short grainy tail, and a little of the soft thump below.
    chip(o, sr, R, t, a, low) {
      const f = lu(R, 2300, 6200);
      tick(o, sr, t, U(R, 0.004, 0.009), a * 1.5, 'bp', f, 0.55, R);
      tick(o, sr, t, U(R, 0.018, 0.034), a * 0.4, 'bp', f * U(R, 0.6, 0.9), 0.5, R);
      tick(o, sr, t, 0.0007, a * 0.5, 'hp', 5000, 0.7, R);
      if (low) tick(o, sr, t, U(R, 0.016, 0.026), a * low * 2.6, 'bp', U(R, 110, 190), 0.7, R);
    },
    // the burnt sugar top of a creme brulee giving way: one good snap, then a few smaller ones in uneven steps
    caramel(sr, R) {
      const o = new Float32Array(Math.ceil(0.42 * sr));
      make.chip(o, sr, R, 0.001, 1, U(R, 0.5, 1));
      let t = 0.001;
      const n = 2 + Math.floor(R() * 5);
      for (let i = 0; i < n; i++) {
        t += R() < 0.6 ? U(R, 0.012, 0.04) : U(R, 0.05, 0.11);
        if (t > 0.36) break;
        make.chip(o, sr, R, t, U(R, 0.12, 0.6), 0.5 * R());
      }
      return finish(o, sr, 0.9);
    },
    // a single small piece of it
    caramelbit(sr, R) {
      const o = new Float32Array(Math.ceil(0.07 * sr));
      make.chip(o, sr, R, 0.001, 1, 0.4 * R());
      if (R() < 0.4) make.chip(o, sr, R, U(R, 0.01, 0.028), 0.35, 0);
      return finish(o, sr, 0.8);
    },
    // a spoon tapping it: a short hollow "tok", low because the custard is what moves
    tok(sr, R) {
      const o = new Float32Array(Math.ceil(0.08 * sr));
      mode(o, sr, 0, U(R, 165, 215), 0.0045, 0.4, U(R, 120, 150));
      tick(o, sr, 0, 0.026, 0.9, 'bp', U(R, 200, 280), 0.8, R);
      tick(o, sr, 0, U(R, 0.01, 0.016), 0.9, 'bp', U(R, 1300, 2500), 0.6, R);
      tick(o, sr, 0, 0.004, 0.3, 'bp', U(R, 3200, 4400), 0.7, R);
      filt(o, sr, 'lp', 6500, 0.7);
      return finish(o, sr, 0.85);
    },
    // a spoon or finger sinking into set custard: a low soft push, and a few tiny wet parts letting go. No rubbing.
    custard(sr, R, p) {
      const dur = U(R, 0.8, 1.25) * (p.dur || 0.15),
        o = new Float32Array(Math.ceil((dur + 0.06) * sr)),
        n0 = Math.floor(dur * sr);
      for (let i = 0; i < n0; i++) {
        const u = i / n0;
        o[i] = (R() * 2 - 1) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.5);
      }
      filt(o, sr, 'bp', U(R, 150, 210), 0.6, U(R, 95, 130));
      filt(o, sr, 'lp', 420, 0.7);
      let m = 1e-6;
      for (let i = 0; i < n0; i++) m = Math.max(m, Math.abs(o[i]));
      for (let i = 0; i < n0; i++) o[i] /= m;
      const n = 2 + Math.floor(R() * (p.n || 5));
      for (let i = 0; i < n; i++)
        tick(
          o,
          sr,
          dur * (0.1 + 0.9 * R()),
          U(R, 0.002, 0.007),
          (0.25 + 0.75 * R() * R()) * 8.5,
          'bp',
          lu(R, 1700, 5200),
          0.8,
          R,
        );
      filt(o, sr, 'lp', 7500, 0.7);
      return finish(o, sr, p.peak || 0.6);
    },
    // Skin on something tacky: noise that comes on softly instead of with a click, then lets go.
    touch(o, sr, R, t, rise, fall, a, f, q = 0.7) {
      const n = Math.ceil((rise + fall * 4) * sr),
        g = new Float32Array(n),
        up = rise * sr;
      for (let i = 0; i < n; i++) g[i] = (R() * 2 - 1) * (i < up ? Math.sin((i / up) * 1.57) : Math.exp(-(i - up) / (fall * sr)));
      filt(g, sr, 'bp', f, q, f * U(R, 0.75, 1.1));
      let m = 1e-6;
      for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(g[i]));
      const i0 = Math.floor(t * sr);
      for (let i = 0; i < n && i0 + i < o.length; i++) o[i0 + i] += (g[i] * a) / m;
    },
    // Mochi: a soft low pat, as when patting dough, with the sticky skin catching the finger in two to five places.
    mochi(sr, R, p) {
      const dur = U(R, 0.8, 1.25) * (p.dur || 0.15),
        o = new Float32Array(Math.ceil((dur + 0.14) * sr));
      make.touch(o, sr, R, 0, 0.007, 0.02, p.pat ?? 0.9, U(R, 130, 210), 0.6);
      make.touch(o, sr, R, 0.002, dur * 0.4, dur * 0.2, 0.26, U(R, 420, 700), 0.5);
      const n = 2 + Math.floor(R() * (p.n || 4));
      for (let i = 0; i < n; i++)
        make.touch(o, sr, R, dur * R(), U(R, 0.002, 0.005), U(R, 0.004, 0.011), 0.2 + 0.55 * R() * R(), lu(R, 1200, 2700), 0.9);
      filt(o, sr, 'lp', 4800, 0.7);
      return finish(o, sr, p.peak || 0.85);
    },
    // Modelling clay: one thick push that swells, drags in small uneven steps and stops dead. Dense, with nothing crunchy in it.
    clay(sr, R, p) {
      const dur = U(R, 0.8, 1.3) * (p.dur || 0.17),
        o = new Float32Array(Math.ceil((dur + 0.1) * sr)),
        n = Math.floor(dur * sr);
      let drag = 1,
        to = 1,
        next = 0;
      for (let i = 0; i < n; i++) {
        if (i >= next) {
          to = 0.25 + 0.75 * R();
          next = i + U(R, 0.008, 0.026) * sr;
        }
        drag += (to - drag) * (1 / (0.004 * sr));
        const u = i / n;
        o[i] = (R() * 2 - 1) * drag * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 1.6);
      }
      filt(o, sr, 'bp', U(R, 950, 1500), 0.4, U(R, 1500, 2300));
      let m = 1e-6;
      for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i]));
      for (let i = 0; i < n; i++) o[i] *= 0.6 / m;
      make.touch(o, sr, R, 0, 0.012, 0.03, 0.5, U(R, 110, 170), 0.6);
      const k = 1 + Math.floor(R() * (p.n || 3));
      for (let i = 0; i < k; i++)
        make.touch(o, sr, R, dur * (0.2 + 0.7 * R()), 0.002, U(R, 0.004, 0.009), 0.25 + 0.5 * R(), lu(R, 900, 3000), 0.8);
      filt(o, sr, 'lp', 4600, 0.7);
      return finish(o, sr, p.peak || 0.85);
    },
    // a sheet of dry glue coming away: soft and stretchy, with a tacky edge
    peelsoft(sr, R) {
      const dur = U(R, 0.18, 0.4),
        o = new Float32Array(Math.ceil((dur + 0.05) * sr));
      let t = 0;
      while (t < dur) {
        tick(o, sr, t, U(R, 0.001, 0.004), 0.3 + 0.7 * R(), 'bp', lu(R, 700, 2600), 1.3, R);
        t += U(R, 0.002, 0.009) * (1 + t / dur);
      }
      slosh(o, sr, 0, dur, 0.25, 500, 900, 1.5, R);
      return finish(o, sr, 0.75);
    },
    // damp sand giving way
    sand(sr, R) {
      const dur = U(R, 0.12, 0.3),
        o = new Float32Array(Math.ceil((dur + 0.03) * sr)),
        n = 90 + Math.floor(R() * 90);
      for (let i = 0; i < n; i++) {
        const u = R();
        tick(
          o,
          sr,
          dur * u,
          U(R, 0.0006, 0.003),
          (0.1 + 0.9 * R() * R()) * Math.sin(Math.PI * Math.min(1, u + 0.25)),
          'bp',
          lu(R, 900, 5200),
          0.8,
          R,
        );
      }
      return finish(o, sr, 0.7);
    },
    // the back of a spoon on a coat
    knock(sr, R) {
      const o = new Float32Array(Math.ceil(0.13 * sr));
      mode(o, sr, 0, U(R, 330, 420), 0.016, 1, U(R, 280, 320));
      mode(o, sr, 0, U(R, 900, 1200), 0.008, 0.5);
      mode(o, sr, 0, U(R, 130, 160), 0.024, 0.6);
      mode(o, sr, 0, U(R, 4200, 5600), 0.03, 0.07); // the spoon itself
      tick(o, sr, 0, 0.001, 0.4, 'hp', 1800, 0.7, R);
      return finish(o, sr, 0.85);
    },
    // an air bubble in the coat
    bubble(sr, R) {
      const o = new Float32Array(Math.ceil(0.1 * sr));
      bubble(o, sr, 0.001, lu(R, 420, 640), 1, 1.1, 1.6);
      make.shard(o, sr, R, 0, 0.45, 1.5, 0.6, 0);
      return finish(o, sr, 0.85);
    },
    // a chewy pearl gives way: a soft pop with a wet edge
    pearl(sr, R) {
      const o = new Float32Array(Math.ceil(0.12 * sr));
      bubble(o, sr, 0.001, lu(R, 260, 400), 1, 1.3, 1.5);
      bubble(o, sr, 0.016, lu(R, 700, 1300), 0.35, 0.4, 2.2);
      tick(o, sr, 0, 0.002, 0.35, 'bp', 1500, 1, R);
      return finish(o, sr, 0.85);
    },
    // coins sliding over each other in a paper pocket
    jingle(sr, R) {
      const o = new Float32Array(Math.ceil(0.55 * sr));
      const n = 4 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) {
        const t = 0.26 * R() ** 1.4,
          f = lu(R, 2300, 4300),
          a = 0.3 + 0.7 * R();
        for (const [k, b, d] of [
          [1, 1, 0.09],
          [1.53, 0.6, 0.06],
          [2.37, 0.45, 0.04],
          [3.11, 0.25, 0.025],
        ])
          mode(o, sr, t, f * k * U(R, 0.99, 1.01), d * U(R, 0.7, 1.3), a * b * 0.4);
        tick(o, sr, t, 0.0008, a * 0.4, 'hp', 3000, 0.7, R);
      }
      for (let i = 0; i < 24; i++) tick(o, sr, 0.35 * R(), U(R, 0.0008, 0.003), 0.18 * R(), 'bp', lu(R, 1500, 5000), 1, R);
      return finish(o, sr, 0.7);
    },
    splash(sr, R) {
      const o = new Float32Array(Math.ceil(0.32 * sr));
      slosh(o, sr, 0, 0.2, 0.7, 800, 300, 2, R);
      for (let i = 0; i < 7; i++) bubble(o, sr, 0.02 + 0.2 * R(), lu(R, 160, 460), 0.3 + 0.6 * R(), 0.3, 1.4);
      filt(o, sr, 'lp', 2600, 0.7);
      return finish(o, sr, 0.8);
    },
    // a blade drawn through
    slice(sr, R) {
      const dur = U(R, 0.09, 0.16),
        o = new Float32Array(Math.ceil((dur + 0.03) * sr));
      for (let i = 0; i < dur * sr; i++) {
        const u = i / sr / dur;
        o[i] = (R() * 2 - 1) * Math.sin(Math.PI * u) * 0.7;
      }
      filt(o, sr, 'bp', 2600, 1.1, 5200);
      for (let i = 0; i < 6; i++) make.shard(o, sr, R, dur * R(), 0.35 * R(), 1.2, 0.5, 0);
      return finish(o, sr, 0.7);
    },
    // dabbing soft wax on with a brush: bristles and a tacky touch
    dab(sr, R) {
      const o = new Float32Array(Math.ceil(0.08 * sr));
      for (let i = 0; i < 6; i++) tick(o, sr, 0.03 * R(), U(R, 0.004, 0.012), 0.5 + 0.5 * R(), 'bp', lu(R, 500, 1500), 0.5, R);
      for (let i = 0; i < 8; i++) tick(o, sr, 0.04 * R(), U(R, 0.0005, 0.0015), 0.5 * R(), 'bp', lu(R, 1800, 4500), 1, R);
      filt(o, sr, 'lp', 4500, 0.7);
      return finish(o, sr, 0.6);
    },
    // a jelly growing back, and what comes out of a blind bag
    appear(sr, R) {
      const o = new Float32Array(Math.ceil(0.3 * sr));
      bubble(o, sr, 0, U(R, 200, 240), 1, 1.4, 1.2);
      bubble(o, sr, 0.07, U(R, 330, 380), 0.6, 1.2, 1.4);
      filt(o, sr, 'lp', 3000, 0.7);
      return finish(o, sr, 0.7);
    },
    // a soft solid squishy set down on the table
    plump(sr, R) {
      const o = new Float32Array(Math.ceil(0.2 * sr));
      mode(o, sr, 0, U(R, 105, 125), 0.022, 0.4, U(R, 60, 70));
      for (let i = 0; i < 9; i++) tick(o, sr, 0.01 * R(), U(R, 0.006, 0.014), 0.8, 'bp', lu(R, 450, 1500), 0.5, R);
      for (let i = 0; i < 18; i++)
        tick(o, sr, 0.01 + 0.13 * R() * R(), U(R, 0.0004, 0.0016), 1.1 * R(), 'bp', lu(R, 1200, 4200), 1, R);
      filt(o, sr, 'lp', 4500, 0.7);
      return finish(o, sr, 0.75);
    },
    // air let out of foam: a breath that sinks
    hush(sr, R) {
      const dur = U(R, 0.26, 0.38),
        o = new Float32Array(Math.ceil((dur + 0.02) * sr)),
        n = Math.floor(dur * sr);
      for (let i = 0; i < n; i++) {
        const t = i / n;
        o[i] = (R() * 2 - 1) * Math.min(1, t * 14) * Math.pow(1 - t, 1.8);
      }
      filt(o, sr, 'bp', U(R, 2200, 2800), 0.5, U(R, 650, 850));
      for (let i = 0; i < 14; i++) tick(o, sr, dur * R(), 0.001, 0.12 * R(), 'bp', lu(R, 1200, 3500), 1, R);
      return finish(o, sr, 0.6);
    },
    // hot wax: a slow thick glug
    dip(sr, R) {
      const o = new Float32Array(Math.ceil(1.5 * sr));
      slosh(o, sr, 0, 0.35, 0.8, 700, 220, 2.5, R);
      for (let i = 0; i < 34; i++) bubble(o, sr, 0.05 + 1.2 * Math.pow(R(), 1.3), lu(R, 110, 420), 0.3 + 0.7 * R(), 0.25, 1.3);
      filt(o, sr, 'lp', 2600, 0.7);
      return finish(o, sr, 0.8);
    },
    // air leaking out after a half-held pop
    deflate(sr, R) {
      const o = new Float32Array(Math.ceil(0.4 * sr));
      for (let i = 0; i < 10; i++)
        bubble(o, sr, (0.3 * i) / 10 + R() * 0.02, lu(R, 140, 320) * (1 - (0.4 * i) / 10), 0.5 + 0.5 * R(), 0.4, 2);
      filt(o, sr, 'lp', 2200, 0.7);
      return finish(o, sr, 0.7);
    },
    // big bursts
    burst(sr, R, p) {
      const o = new Float32Array(Math.ceil(0.7 * sr));
      mode(o, sr, 0, U(R, 75, 95), 0.05, 0.55, 45);
      tick(o, sr, 0, 0.002, 0.8, 'lp', 2500, 0.7, R);
      if (p.kind === 'foam') {
        for (let i = 0; i < 120; i++) {
          const a = Math.pow(R(), 2.5);
          tick(
            o,
            sr,
            0.004 + 0.3 * Math.pow(R(), 1.6),
            U(R, 0.0004, 0.0018),
            (0.15 + a) * 3,
            'bp',
            lu(R, p.lo || 1200, p.hi || 4500),
            1.1,
            R,
          );
        }
        if (!p.dry) slosh(o, sr, 0, 0.2, 0.35, 900, 300, 1.5, R);
      }
      if (p.kind === 'wet') {
        slosh(o, sr, 0, 0.3, 1, 800, 220, 2.5, R);
        for (let i = 0; i < 60; i++)
          bubble(o, sr, 0.36 * Math.pow(R(), 1.6), lu(R, p.lo || 160, p.hi || 900), 0.3 + 0.7 * R() * R(), 0.35, 1.8);
      }
      if (p.kind === 'dough') {
        for (let i = 0; i < 130; i++)
          tick(
            o,
            sr,
            0.003 + 0.28 * Math.pow(R(), 1.8),
            U(R, 0.0006, 0.0035),
            (0.12 + Math.pow(R(), 2.5)) * 3,
            'bp',
            lu(R, p.lo || 700, p.hi || 3400),
            0.8,
            R,
          );
      }
      if (p.kind === 'snow') {
        for (let i = 0; i < 90; i++) {
          const t = 0.4 * Math.pow(R(), 1.5);
          tick(o, sr, t, U(R, 0.002, 0.01), (0.2 + Math.pow(R(), 2)) * 1.6, 'lp', lu(R, 1300, 3000), 0.8, R);
        }
      }
      if (p.squeak) {
        const sq = make.squeak(sr, R, { dur: 0.16, f: p.squeak, glide: 0.6, air: 0.08 });
        for (let i = 0; i < sq.length && i < o.length; i++) o[i] += sq[i] * 0.6;
      }
      filt(o, sr, 'lp', 5000, 0.7);
      filt(o, sr, 'hp', 40, 0.7);
      return finish(o, sr, 0.95);
    },
  };
  // render a bank of variations of one recipe
  const bank = (sr, name, p = {}, n = 8, seed = 1) => {
    const out = [];
    for (let v = 0; v < n; v++) out.push(make[name](sr, rng(seed * 7919 + v * 104729), p));
    return out;
  };
  return { bank, make, rng };
})();

export { DSP };
