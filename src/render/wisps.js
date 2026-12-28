// Soft little pictures that float up from a toy: steam from a hot spring, stars from the night sky.
import * as T from '../lib/three.js';
import { rnd } from '../lib/util.js';
import { scene } from './scene.js';

const MOST = 26;

function picture(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  draw(c.getContext('2d'));
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const LOOK = {
  steam: {
    draw: (g) => {
      const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      f.addColorStop(0, 'rgba(255,255,255,.9)');
      f.addColorStop(0.45, 'rgba(255,255,255,.4)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, 64, 64);
    },
    life: [2.2, 3.4],
    size: [0.16, 0.28],
    grow: 1.7,
    clear: 0.85,
    up: [0.16, 0.3],
    wide: 0.05,
  },
  stars: {
    draw: (g) => {
      // four thin points
      g.fillStyle = '#ffb31a';
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 ? 7 : 30;
        g.lineTo(32 + Math.sin(a) * r, 32 - Math.cos(a) * r);
      }
      g.fill();
      g.fillStyle = '#fff3b8';
      g.beginPath();
      g.arc(32, 32, 7, 0, 7);
      g.fill();
    },
    life: [0.9, 1.7],
    size: [0.09, 0.18],
    grow: 0,
    clear: 1,
    up: [0.25, 0.7],
    wide: 0.45,
  },
  hearts: {
    draw: (g) => {
      g.fillStyle = '#ff5f86';
      g.beginPath();
      g.moveTo(32, 56);
      g.bezierCurveTo(-8, 28, 12, 2, 32, 20);
      g.bezierCurveTo(52, 2, 72, 28, 32, 56);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath();
      g.ellipse(20, 21, 5, 3.4, -0.7, 0, 7);
      g.fill();
    },
    life: [1, 1.8],
    size: [0.08, 0.14],
    grow: 0,
    clear: 1,
    up: [0.35, 0.7],
    wide: 0.3,
  },
  zzz: {
    draw: (g) => {
      g.font = '900 58px "Baloo 2", "Arial Rounded MT Bold", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 9;
      g.strokeStyle = '#ffffff';
      g.strokeText('z', 32, 30);
      g.fillStyle = '#8a74d6';
      g.fillText('z', 32, 30);
    },
    life: [2.4, 2.8],
    size: [0.13, 0.17],
    grow: 0,
    clear: 1,
    up: [0.2, 0.24],
    wide: 0.02,
    drift: 0.1,
  },
};
/** @type {any[]} */
let all = [];
const pool = [];

export function clearWisps() {
  for (const w of all) {
    w.m.visible = false;
    pool.push(w.m);
  }
  all = [];
}

/** @param {'steam' | 'stars'} kind @param {T.Vector3} at */
export function wisp(kind, at) {
  if (all.length >= MOST) return;
  const k = LOOK[kind];
  k.map ??= picture(k.draw);
  let m = pool.pop();
  if (!m) {
    m = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
    scene.add(m);
  }
  m.material.map = k.map;
  m.material.rotation = kind === 'steam' ? rnd(0, 6) : 0;
  m.material.needsUpdate = true;
  m.position.copy(at);
  m.visible = true;
  const life = rnd(...k.life);
  const v = [rnd(-k.wide, k.wide) + (k.drift || 0), rnd(...k.up), rnd(-k.wide, k.wide)];
  all.push({ m, k, t: 0, life, size: rnd(...k.size), v, turn: rnd(-0.3, 0.3), wave: rnd(0, 6) });
}

export function updWisps(dt) {
  if (!all.length) return;
  all = all.filter((w) => {
    w.t += dt;
    const p = w.t / w.life;
    if (p >= 1) {
      w.m.visible = false;
      pool.push(w.m);
      return false;
    }
    const sway = Math.sin(w.t * 2 + w.wave) * 0.05;
    w.m.position.x += (w.v[0] + sway) * dt;
    w.m.position.y += w.v[1] * dt;
    w.m.position.z += w.v[2] * dt;
    // steam swells and thins out; a star flashes and shrinks
    const bright = Math.min(1, p * 5) * (1 - p);
    w.m.scale.setScalar(
      w.size *
        (w.k.grow
          ? 1 + w.k.grow * p
          : 2 * Math.min(1, p * 6) * (1 - p) * (w.k.drift ? 1 : 0.8 + 0.2 * Math.sin(w.t * 16 + w.wave))),
    );
    w.m.material.opacity = w.k.grow ? bright * w.k.clear : 1;
    if (w.k.grow) w.m.material.rotation += w.turn * dt;
    return true;
  });
}
