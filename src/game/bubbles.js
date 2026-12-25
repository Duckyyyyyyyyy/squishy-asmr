// Air bubbles that set in a thick coat. Poke one, or tap it with the spoon, and it pops.
import { A } from '../audio/player.js';
import * as T from '../lib/three.js';
import { rnd } from '../lib/util.js';

const dome = new T.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
const UP = new T.Vector3(0, 1, 0);
const n = new T.Vector3();

export function clearBubbles(sq) {
  for (const b of sq.bubbles || []) {
    b.m.removeFromParent();
    b.m.material.dispose();
  }
  sq.bubbles = [];
}

// a few on the side you see, bigger ones the thicker the coat
export function growBubbles(sq) {
  clearBubbles(sq);
  const { shell } = sq;
  if (shell.kind.film || shell.kind.crumbles || sq.N < 200) return;
  const many = Math.min(7, Math.round(shell.deep * 0.45 + rnd(0.5, 2)));
  const e = sq.mesh.matrixWorld.elements;
  const n0 = sq.g.attributes.aN0.array;
  for (let tries = 0; tries < 400 && sq.bubbles.length < many; tries++) {
    const i = Math.floor(Math.random() * sq.N);
    if (sq.wax[i] < 0.5) continue;
    // facing you, and on a smooth broad part
    const z = e[2] * n0[i * 3] + e[6] * n0[i * 3 + 1] + e[10] * n0[i * 3 + 2];
    const flat = n0[i * 3] * sq.rn[i * 3] + n0[i * 3 + 1] * sq.rn[i * 3 + 1] + n0[i * 3 + 2] * sq.rn[i * 3 + 2];
    if (z < 0.35 || flat < 0.93) continue;
    const at = [sq.rest[i * 3], sq.rest[i * 3 + 1], sq.rest[i * 3 + 2]];
    if (sq.bubbles.some((b) => Math.hypot(b.at[0] - at[0], b.at[1] - at[1], b.at[2] - at[2]) < 0.2)) continue;
    const c = shell.layers[shell.layers.length - 1] || new T.Color(1, 1, 1);
    const m = new T.Mesh(
      dome,
      new T.MeshPhysicalMaterial({
        color: c
          .clone()
          .lerp(new T.Color(0.95, 0.95, 0.95), 0.1 * shell.kind.frost)
          .multiplyScalar(0.9),
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.8,
      }),
    );
    m.renderOrder = 7;
    sq.group.add(m);
    sq.bubbles.push({ m, i, at, r: rnd(0.03, 0.05) + 0.0018 * shell.deep, t: 0 });
  }
}

export function updateBubbles(sq, dt) {
  if (!sq.bubbles?.length) return;
  const p = sq.g.attributes.position.array;
  const nor = sq.g.attributes.normal.array;
  const { shell } = sq;
  sq.bubbles = sq.bubbles.filter((b) => {
    const q = shell.piece[b.i];
    // it goes when its bit of the coat has broken loose
    if (sq.wax[b.i] < 0.04 || shell.gone[q] || (shell.sheets[q] && shell.size[q] < 0.3)) {
      b.m.removeFromParent();
      b.m.material.dispose();
      return false;
    }
    b.t += dt;
    n.set(nor[b.i * 3], nor[b.i * 3 + 1], nor[b.i * 3 + 2]).normalize();
    b.m.position.set(p[b.i * 3], p[b.i * 3 + 1], p[b.i * 3 + 2]).addScaledVector(n, shell.thick * 0.9);
    b.m.quaternion.setFromUnitVectors(UP, n);
    const s = b.r * Math.min(1, b.t * 3) * (1 + 0.03 * Math.sin(b.t * 5 + b.i));
    b.m.scale.set(s, s * 0.8, s);
    return true;
  });
}

// returns true if one popped
export function popBubble(sq, f, events) {
  const hit = (sq.bubbles || []).find((b) => Math.hypot(b.at[0] - f.ax, b.at[1] - f.ay, b.at[2] - f.az) < b.r + 0.07);
  if (!hit) return false;
  sq.bubbles.splice(sq.bubbles.indexOf(hit), 1);
  hit.m.removeFromParent();
  hit.m.material.dispose();
  for (let k = 0; k < 8; k++) sq.shell.crumbAt(hit.i, 0.9, 0.8);
  A.bubble(hit.r);
  sq.shell.strike({ ...f, r: 0.16 }, events);
  return true;
}
