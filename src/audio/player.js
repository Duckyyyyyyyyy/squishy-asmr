import { DSP } from './dsp.js';
import { LEAD, MARK, PACKS } from './packs.js';
import { G, PR } from './profiles.js';
import { rndc } from '../lib/util.js';

const A = {
  ctx: null,
  on: true,
  P: PR.butter,
  key: 'butter',
  B: {},
  asked: {},
  last: {},
  e: 0,
  es: 0,
  lastSq: 0,
  lastWob: 0,
  pp: 0,
  voices: 0,
  psqv: 0,
  init() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) {}
    const ctx = (this.ctx = new AC()),
      sr = ctx.sampleRate;
    // gentle safety limiter so stacked squishes never clip
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -10;
    lim.knee.value = 6;
    lim.ratio.value = 8;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    lim.connect(ctx.destination);
    this.out = ctx.createGain();
    this.out.gain.value = this.on ? 0.85 : 0;
    this.out.connect(lim);
    // a squishy can ask for a softer, more muffled sound; this filter does that
    this.soft = ctx.createBiquadFilter();
    this.soft.type = 'lowpass';
    this.soft.Q.value = 0.5;
    this.soft.frequency.value = 20000;
    this.soft.connect(this.out);
    // a silent looping media element puts iOS into playback mode, so the silent switch doesn't mute it
    try {
      const n = 4000,
        b = new ArrayBuffer(44 + n * 2),
        v = new DataView(b),
        w = (o, s) => {
          for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
        };
      w(0, 'RIFF');
      v.setUint32(4, 36 + n * 2, true);
      w(8, 'WAVE');
      w(12, 'fmt ');
      v.setUint32(16, 16, true);
      v.setUint16(20, 1, true);
      v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true);
      v.setUint32(28, 16000, true);
      v.setUint16(32, 2, true);
      v.setUint16(34, 16, true);
      w(36, 'data');
      v.setUint32(40, n * 2, true);
      const el = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
      el.loop = true;
      el.setAttribute('playsinline', '');
      el.play().catch(() => {});
      this.el = el;
    } catch (e) {}
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, sr);
    s.connect(ctx.destination);
    s.start(0);
    ctx.resume();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.ctx.state !== 'running') this.ctx.resume();
    });
    this.load('thud', G.thud);
    this.load('appear', G.appear);
    this.load('plump', G.plump);
    this.profile(this.P);
    const rest = Object.keys(G),
      step = () => {
        const k = rest.shift();
        if (k) {
          this.load(k, G[k]);
          setTimeout(step, 0);
        }
      };
    setTimeout(step, 0);
  },
  // fetch a set of recordings the first time something needs it; until it is here, sounds made in code stand in
  want(key) {
    const c = this.ctx;
    if (!c || this.asked[key]) return;
    this.asked[key] = true;
    const R = PACKS[key];
    fetch(R.url)
      .then((r) => {
        if (!r.ok) throw 0;
        return r.arrayBuffer();
      })
      .then(
        (ab) =>
          new Promise((ok, no) => {
            const p = c.decodeAudioData(ab, ok, no);
            if (p && p.catch) p.catch(no);
          }),
      )
      .then((buf) => {
        const sr = buf.sampleRate,
          d = buf.getChannelData(0);
        let k = 0;
        for (let i = 0; i < sr * (LEAD - 0.02); i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i;
        const from = k / sr - MARK + LEAD;
        const cut = (t, l) => {
          const a = Math.floor((from + t) * sr),
            n = Math.min(d.length - a, Math.ceil(l * sr)),
            b = c.createBuffer(1, n, sr);
          b.getChannelData(0).set(d.subarray(a, a + n));
          return b;
        };
        for (const k in R.sets || {}) this.B[key + ':' + k] = R.sets[k].map(([t, l]) => cut(t, l));
        if (R.phrase) this.B[key + ':phrase'] = R.phrase.map(([t, l]) => cut(t, l));
        if (R.crackle) {
          const [t0, st, n, l] = R.crackle;
          this.B[key + ':crackle'] = Array.from({ length: n }, (_, i) => cut(t0 + i * st, l));
        }
      })
      .catch(() => {
        this.asked[key] = false;
      });
  },
  // the recordings this kind of toy uses
  wantFor(P) {
    if (P.real || P.phrase) this.want('real');
    if (P.keyboard) this.want('key');
    if (P.purr) this.want('purr');
    if (P.wave) this.want('sea');
  },
  load(name, spec, seed) {
    if (this.B[name]) return;
    const sr = this.ctx.sampleRate,
      [recipe, p, n] = spec;
    this.B[name] = DSP.bank(sr, recipe, p || {}, n || 8, seed || name.length * 31 + name.charCodeAt(0)).map((d) => {
      const b = this.ctx.createBuffer(1, d.length, sr);
      b.getChannelData(0).set(d);
      return b;
    });
  },
  // resolve a profile slot, which may point at another slot or a shared sound, to a bank name
  slot(k) {
    const P = this.P;
    let v = P[k],
      guard = 0;
    while (typeof v === 'string' && guard++ < 4) {
      if (G[v]) return v;
      k = v;
      v = P[v];
    }
    if (!Array.isArray(v)) return null;
    const name = this.key + ':' + k;
    if (this.ctx) this.load(name, v);
    return name;
  },
  profile(P) {
    this.stopPurr();
    this.P = P;
    this.key = Object.keys(PR).find((k) => PR[k] === P) || 'x';
    this.e = 0;
    if (!this.ctx) return;
    this.wantFor(P);
    this.endPhrase();
    if (this.soft) this.soft.frequency.value = P.lp || 20000;
    // what a first touch needs is made now; the rest follows a moment later so the tap stays quick
    const now = ['press', 'squish', 'squeak', 'crk', 'thock', 'up', 'rustle', 'purr'],
      later = ['alt', 'release', 'rise', 'wobble', 'stretch', 'strain', 'squeakIn', 'creak', 'pop'];
    for (const k of now) this.slot(k);
    const key = this.key,
      step = () => {
        if (this.key !== key) return;
        const k = later.shift();
        if (k) {
          this.slot(k);
          setTimeout(step, 0);
        }
      };
    setTimeout(step, 0);
  },
  play(name, gain = 1, rate = 1, when = 0) {
    const c = this.ctx;
    if (!c || !this.on || !name || c.state !== 'running') return;
    const bank = this.B[name];
    if (!bank) return;
    if (this.voices > 22 && gain < 0.9) return;
    let i = Math.floor(Math.random() * bank.length);
    if (bank.length > 1 && i === this.last[name]) i = (i + 1) % bank.length;
    this.last[name] = i;
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = bank[i];
    s.playbackRate.value = rate;
    g.gain.value = Math.min(1, gain) * (this.P.lvl || 1);
    s.connect(g);
    g.connect(this.P.lp ? this.soft : this.out);
    s.start(c.currentTime + when);
    this.voices++;
    s.onended = () => {
      this.voices--;
      g.disconnect();
    };
  },
  hit(k, a, depth = 0) {
    const n = this.slot(k);
    if (n) this.play(n, a, rndc(0.94, 1.06) * (1.06 - 0.14 * Math.min(1, depth * 3)));
  },
  setOn(v) {
    this.on = v;
    if (!v) {
      this.endPhrase();
      this.stopPurr();
    }
    if (this.out) this.out.gain.setTargetAtTime(v ? 0.85 : 0, this.ctx.currentTime, 0.02);
  },
  // called every frame with what the squishy is doing
  frame(s, dt) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.on) return;
    const P = this.P,
      now = c.currentTime;
    // under a wax shell the crunch leads and the squishy's own sound is muffled
    this.waxed = s.wax > 0.05;
    const mu = this.waxed ? 0.35 : 1;
    // pushing in: every 'step' of dent depth earns one squish, louder the faster you push
    if (P.squish) {
      const r = s.press + s.slide * 0.25;
      this.e += r * dt;
      if (this.e > P.step && now - this.lastSq > P.gap) {
        this.e = Math.min(this.e - P.step, P.step);
        this.lastSq = now;
        const a = (0.22 + 0.78 * Math.pow(Math.min(1, r / 1.1), 0.7)) * (P.body || 1) * (this.ph ? 0.6 : 1) * mu,
          k = P.alt && Math.random() < 0.35 ? 'alt' : 'squish';
        this.hit(k, a, s.depth);
      }
    }
    // sticky crackle: a stream of tiny clicks whose rate follows how fast you push and knead
    if (P.ck) {
      const ra =
        P.ck *
        (Math.min(1.4, s.press) * 60 +
          s.slide * 45 +
          (s.pressing ? 1.5 : 0) +
          (s.pressing ? 0 : Math.min(0.15, s.rise) * (P.ckRise || 0)));
      const dr = Math.min(1, s.press * 0.9 + s.slide * 0.8 + 0.2),
        real = P.real && this.B['real:crackle'],
        n = real ? 'real:crackle' : this.slot('crk'),
        cr = real ? P.ckRate || 1 : 1;
      let e = ra * dt * (this.ph ? 0.3 : 1) * (real ? 0.8 : 1);
      while (Math.random() < e) {
        const r = Math.random();
        this.play(
          n,
          (0.18 + 0.82 * r * r) * (0.3 + 0.7 * dr) * (real ? 0.85 : 1) * mu,
          cr * rndc(0.88, 1.14),
          Math.random() * dt,
        );
        e -= 1;
      }
    }
    // a fresh squeak when you push harder again while holding
    if (P.squeak && s.press > 0.5 && now - this.lastSq > 0.3 && s.depth > 0.06 && s.press > this.pp * 1.6) {
      this.lastSq = now;
      this.squeak(s.depth, 0.55);
    }
    this.pp = s.press * 0.5 + (this.pp || 0) * 0.5;
    // springing back: foam crackles faintly as it rises
    if (P.rise && !s.pressing && s.rise > 0.004) {
      let e = Math.min(40, s.rise * P.riseK) * dt;
      while (Math.random() < e) {
        this.hit('rise', 0.1 + Math.min(0.5, s.rise * 4) * Math.random());
        e -= 1;
      }
    }
    // jelly wobble: a bloop at each swing of a big wobble
    if (P.wobble && !s.pressing) {
      const v = s.sqv;
      if (v > 0 !== this.psqv > 0 && Math.abs(v - this.psqv) > 0.25 && now - this.lastWob > 0.09) {
        this.lastWob = now;
        this.hit('wobble', Math.min(1, 0.2 + Math.abs(v - this.psqv) * 0.35));
      }
    }
    this.psqv = s.sqv;
    // the water inside: a real wave breaks each time the water runs up one end of the toy, louder the higher it climbs
    if (P.wave && s.surge > 0 && now - (this.lastWave || 0) > 0.3) {
      this.lastWave = now;
      this.play('sea:wave', P.wave * (0.04 + 0.96 * Math.pow(s.surge, 1.5)) * mu, rndc(0.94, 1.08));
    }
    // stretching
    if (s.dten > 0 && P.stretch) {
      this.es += s.dten;
      if (this.es > (P.sstep || 0.07)) {
        this.es = 0;
        this.hit('stretch', 0.25 + Math.min(0.6, (s.dten / dt) * 0.4));
      }
    }
    // holding to pop: strain that speeds up as the pressure builds
    if (s.hold > 0 && P.strain && Math.random() < (1.5 + 14 * s.hold * s.hold) * dt) this.hit('strain', 0.12 + 0.5 * s.hold, 0);
    // purring: starts when you touch her, keeps going while you play and a little after, then fades
    if (P.purr) {
      if (s.pet) this.purrUntil = now + 1.4;
      if (now < (this.purrUntil || 0)) {
        if (!this.pv) {
          const g = c.createGain();
          g.gain.value = 0;
          g.gain.setTargetAtTime(1, now, 0.12);
          g.connect(this.out);
          this.pv = { g, end: now, srcs: [] };
        }
        const pv = this.pv,
          bank = this.B['purr:breath'] || this.B[this.slot('purr')];
        if (bank && now > pv.end - 0.25) {
          let j = Math.floor(Math.random() * bank.length);
          if (bank.length > 1 && j === pv.last) j = (j + 1) % bank.length;
          pv.last = j;
          const b = bank[j],
            src = c.createBufferSource(),
            t0 = Math.max(now, pv.end);
          src.buffer = b;
          src.connect(pv.g);
          src.start(t0);
          pv.end = t0 + (b.duration || b.length / c.sampleRate);
          pv.srcs = pv.srcs.filter((x) => x.e > now);
          pv.srcs.push({ s: src, e: pv.end });
        }
      } else this.stopPurr();
    }
    // brushing the grass and tulips on top
    if (P.rustle && s.grass) {
      let e = s.grass * (2 + Math.min(1.4, s.press) * 22 + s.slide * 30) * dt;
      while (Math.random() < e) {
        this.hit('rustle', 0.2 + 0.45 * Math.random());
        e -= 1;
      }
    }
    // painting wax
    if (s.brush > 0.05 && Math.random() < s.brush * 9 * dt) this.play('dab', 0.25 + 0.3 * s.brush, rndc(0.9, 1.15));
  },
  stopPurr() {
    const pv = this.pv;
    if (!pv || !this.ctx) return;
    this.pv = null;
    const now = this.ctx.currentTime;
    pv.g.gain.setTargetAtTime(0, now, 0.3);
    for (const x of pv.srcs)
      try {
        x.s.stop(now + 1.6);
      } catch (e) {}
    setTimeout(() => {
      try {
        pv.g.disconnect();
      } catch (e) {}
    }, 2200);
  },
  squeak(depth, a) {
    const n = this.slot('squeak');
    if (n) this.play(n, a, rndc(0.97, 1.03) * (0.9 + depth * 1.6));
  },
  press(force = 1, grass = false) {
    if (!this.ctx) return;
    const P = this.P;
    this.e = 0;
    this.lastSq = this.ctx.currentTime;
    if (P.rustle && grass) this.hit('rustle', 0.8);
    if (P.thock) {
      this.play(
        this.B['key:press'] ? 'key:press' : this.slot('thock'),
        Math.min(1, 0.75 + 0.25 * force),
        (P.krate || 1) * rndc(0.97, 1.03),
      );
      return;
    }
    if (P.squeak) {
      this.squeak(0.1 * force, 0.85);
      return;
    }
    this.phrase(force);
    this.hit(P.press || 'squish', 0.75 * (P.body || 1) * (this.waxed ? 0.35 : 1));
  },
  release(depth = 0) {
    const P = this.P;
    this.endPhrase();
    if (P.up) {
      this.play(this.B['key:release'] ? 'key:release' : this.slot('up'), 0.6, (P.krate || 1) * rndc(0.96, 1.05));
      return;
    }
    if (P.squeakIn) {
      if (depth > 0.04) this.play(this.slot('squeakIn'), Math.min(0.8, 0.25 + depth * 2), rndc(0.95, 1.05));
      return;
    }
    if (P.release && depth > 0.02) this.hit('release', Math.min(1, 0.35 + depth * 2));
  },
  // a whole recorded squeeze starts with the press and is faded out when you let go
  phrase(force = 1) {
    const P = this.P,
      b = this.B['real:phrase'],
      c = this.ctx;
    if (!P.phrase || !b || !this.on || c.state !== 'running') return;
    this.endPhrase();
    let i = Math.floor(Math.random() * b.length);
    if (i === this.lastPh) i = (i + 1) % b.length;
    this.lastPh = i;
    const s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = b[i];
    s.playbackRate.value = (P.ckRate || 1) * rndc(0.96, 1.04);
    g.gain.value = Math.min(1, P.phrase * (0.75 + 0.25 * force)) * (P.lvl || 1) * (this.waxed ? 0.4 : 1);
    s.connect(g);
    g.connect(P.lp ? this.soft : this.out);
    s.start();
    const ph = (this.ph = { s, g });
    s.onended = () => {
      g.disconnect();
      if (this.ph === ph) this.ph = null;
    };
  },
  endPhrase() {
    const ph = this.ph;
    if (!ph) return;
    this.ph = null;
    const t = this.ctx.currentTime;
    try {
      ph.g.gain.setTargetAtTime(0, t, 0.04);
      ph.s.stop(t + 0.25);
    } catch (e) {}
  },
  grain(k, a = 1, w = 0) {
    if (G[k]) this.play(k, a, rndc(0.92, 1.1), w);
  },
  pop(waxed) {
    if (this.P.keyboard) {
      const n = this.B['key:press'] ? 'key:press' : this.slot('thock');
      for (let i = 0; i < 4; i++) this.play(n, 0.9 - 0.12 * i, (this.P.krate || 1) * rndc(0.96, 1.05), i * 0.07);
    } else this.play(this.slot('pop'), 1, rndc(0.95, 1.05));
    if (waxed) {
      if (this.B['wax:phrase']) {
        this.play('wax:phrase', 1, rndc(0.97, 1.06));
        for (let i = 0; i < 5; i++) this.play('wax:crackle', 0.7 + 0.3 * Math.random(), rndc(0.95, 1.1), i * 0.03);
      } else {
        for (let i = 0; i < 14; i++) this.play('crack', 0.6 + 0.4 * Math.random(), rndc(0.85, 1.2), i * 0.012);
        this.play('snap', 1, 1, 0.002);
      }
    }
  },
  // the spoon: a dull knock on foam, a clack on a hard coat, deeper the thicker it is
  knock(shell) {
    if (!shell) return this.hit('press', 0.7) ?? this.grain('thud', 0.8);
    if (shell.kind.sound === 'caramel') return this.play('tok', 0.6, rndc(0.93, 1.07));
    this.play('knock', shell.kind.crumbles ? 0.3 : 0.9, (shell.kind.sound === 'sugar' ? 1.7 : 1.15) - 0.03 * shell.deep);
  },
  bubble(r) {
    this.play('bubble', 0.9, 1.5 - r * 8);
  },
  pearl(r) {
    this.play('pearl', 1, 1.5 - r * 5);
  },
  jingle(a) {
    this.play('jingle', a, rndc(0.92, 1.1));
  },
  // what was in the blind bag
  reveal() {
    this.play('sugar', 0.9, 0.8);
    this.play('appear', 0.9, 1);
    this.play('appear', 0.7, 1.35, 0.12);
    this.play('appear', 0.7, 1.7, 0.24);
  },
  // relax mode: softer and duller, down to nothing; 0 is back to normal
  calm(k) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(this.on ? (k ? 0.5 * k : 0.85) : 0, now, 0.4);
  },
  splash() {
    this.play('splash', 0.35, rndc(0.9, 1.2));
  },
  slice() {
    this.play('slice', 0.5, rndc(0.9, 1.15));
  },
  // the other coats have cracks of their own; true if it was one of them
  coatCrack(amt, shell, drop) {
    const k = shell?.kind.sound;
    if (!k || k === 'wax') return false;
    const a = Math.min(0.95, 0.35 + amt * 0.02);
    const deep = 1.12 - 0.028 * shell.deep;
    if (k === 'choc') {
      this.play('choc', a, deep * rndc(0.92, 1.08));
      if (amt > 20) this.play('choc', a * 0.7, deep * rndc(0.8, 0.95), 0.05);
    } else if (k === 'sugar') {
      for (let n = 0; n < (amt > 20 ? 3 : 2); n++)
        this.play('sugar', a * (1 - n * 0.25), deep * rndc(0.9, 1.35), n * rndc(0.02, 0.06));
    } else if (k === 'caramel') {
      // whole breaks keep their distance; what falls in between is a small piece, so it never turns into a hiss
      const now = this.ctx?.currentTime || 0;
      if (!drop && amt > 1.5 && !(this.sugarUntil > now)) {
        this.play('caramel', Math.min(1, a + 0.35), rndc(0.9, 1.1));
        this.sugarUntil = now + rndc(0.16, 0.3);
        this.bitUntil = now + 0.05;
      } else if (!(this.bitUntil > now)) {
        this.play('caramelbit', a * rndc(0.4, 1.1), rndc(0.88, 1.15));
        this.bitUntil = now + rndc(0.03, 0.09);
      }
    } else if (k === 'glue') this.play(drop ? 'peelsoft' : 'crinkle', a * 0.8, rndc(0.8, 1.1));
    else this.play('sand', a * (drop ? 0.5 : 0.9), rndc(0.85, 1.15));
    return true;
  },
  waxBreak(shell) {
    if (this.coatCrack(14, shell, true)) return;
    const c = this.ctx;
    if (!c || !this.on) return;
    if (this.B['wax:crackle']) this.play('wax:crackle', rndc(0.55, 0.8), rndc(0.95, 1.12));
    else this.grain('crack', 0.7);
  },
  // the wax shell cracking as you squeeze: one recorded wax crunch at a time, plus single cracks
  waxCrack(amt, shell) {
    if (this.coatCrack(amt, shell, false)) return;
    const low = shell ? 1.1 - 0.027 * shell.deep : 1; // a thick coat breaks with a deeper crack
    if (shell && shell.deep > 6 && amt > 12) this.play('knock', 0.5, 0.75 - 0.015 * shell.deep);
    const c = this.ctx;
    if (!c || !this.on) return;
    const a = Math.min(0.85, 0.4 + amt * 0.02);
    if (this.B['wax:phrase']) {
      const now = c.currentTime;
      if (!(this.waxUntil > now) && amt > 1.5) {
        this.play('wax:phrase', a, low * rndc(0.96, 1.05));
        this.waxUntil = now + 0.55;
      } else {
        const n = Math.min(3, Math.ceil(amt * 0.1));
        for (let k = 0; k < n; k++)
          this.play('wax:crackle', a * (0.6 + 0.4 * Math.random()), low * rndc(0.94, 1.08), k * rndc(0.005, 0.03));
      }
      return;
    }
    const n = Math.min(7, Math.ceil(amt * 0.25));
    for (let k = 0; k < n; k++) this.grain(k === 0 && amt > 40 ? 'snap' : 'crack', a, k * rndc(0.004, 0.02));
  },
  dip() {
    this.play('dip', 0.9);
  },
  boing() {
    if (this.P.keyboard) {
      this.play(this.B['key:release'] ? 'key:release' : this.slot('up'), 0.5, rndc(0.97, 1.03));
      return;
    }
    this.play(this.P.jelly ? 'appear' : 'plump', 0.6, rndc(0.95, 1.05));
  },
  deflate(p) {
    if (this.P.keyboard) {
      this.play(this.B['key:release'] ? 'key:release' : this.slot('up'), 0.5, rndc(0.96, 1.04));
      return;
    }
    this.play(this.P.jelly ? 'deflate' : 'hush', 0.3 + 0.5 * p, rndc(0.9, 1.1));
  },
  peel() {
    if (this.B['wax:phrase']) {
      this.play('wax:phrase', 0.8, rndc(0.9, 1));
      this.play('wax:phrase', 0.55, rndc(0.85, 0.95), 0.35);
      return;
    }
    for (let i = 0; i < 14; i++) this.play('crinkle', 0.5 + 0.4 * Math.random(), rndc(0.9, 1.1), i * 0.035);
  },
};

export { A };
