import * as T from '../lib/three.js';
import { rnd, tmpC } from '../lib/util.js';
import { scene } from './scene.js';

// particles
const PMAX = 320,
  parts = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.45 }), PMAX);
parts.instanceMatrix.setUsage(T.DynamicDrawUsage);
parts.frustumCulled = false;
scene.add(parts);
const PS = [],
  dummy = new T.Object3D();
for (let i = 0; i < PMAX; i++) {
  PS.push({ life: 0 });
  parts.setColorAt(i, tmpC.setRGB(1, 1, 1));
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  parts.setMatrixAt(i, dummy.matrix);
}
let pNext = 0;
// big wax shell pieces that come off the squishy and fall
const SHELLS = [];
function shell(g, at, dir, boost) {
  if (SHELLS.length >= 18) {
    const o = SHELLS.shift();
    scene.remove(o.m);
    o.m.geometry.dispose();
    o.m.material.dispose();
  }
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.92,
      side: T.DoubleSide,
    }),
  );
  m.position.copy(at);
  scene.add(m);
  const vel = dir
    .clone()
    .multiplyScalar(rnd(0.7, 1.3) * boost)
    .add(new T.Vector3(rnd(-0.25, 0.25), rnd(0.5, 1.1) * boost, rnd(-0.25, 0.25)));
  SHELLS.push({ m, v: vel, av: new T.Vector3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)), life: rnd(2.4, 3), rest: false });
}
function updShells(dt) {
  for (let k = SHELLS.length - 1; k >= 0; k--) {
    const o = SHELLS[k];
    o.life -= dt;
    if (o.life <= 0) {
      scene.remove(o.m);
      o.m.geometry.dispose();
      o.m.material.dispose();
      SHELLS.splice(k, 1);
      continue;
    }
    if (!o.rest) {
      o.v.y -= 6 * dt;
      o.m.position.addScaledVector(o.v, dt);
      o.m.rotation.x += o.av.x * dt;
      o.m.rotation.y += o.av.y * dt;
      o.m.rotation.z += o.av.z * dt;
      if (o.m.position.y < -0.78) {
        o.m.position.y = -0.78;
        o.v.y *= -0.2;
        o.v.x *= 0.5;
        o.v.z *= 0.5;
        o.av.multiplyScalar(0.4);
        if (Math.abs(o.v.y) < 0.15) {
          o.rest = true;
        }
      }
    }
    if (o.life < 0.5) {
      o.m.material.opacity = (0.92 * o.life) / 0.5;
    }
  }
}
function spawn(pos, vel, col, s, flat) {
  const p = PS[pNext];
  pNext = (pNext + 1) % PMAX;
  p.p = pos.clone();
  p.v = vel;
  p.life = rnd(1.6, 2.6);
  p.s = s;
  p.flat = flat;
  p.r = new T.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  p.av = new T.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8));
  parts.setColorAt(PS.indexOf(p), col);
  parts.instanceColor.needsUpdate = true;
}
function updParts(dt) {
  for (let i = 0; i < PMAX; i++) {
    const p = PS[i];
    if (p.life <= 0) {
      continue;
    }
    p.life -= dt;
    p.v.y -= 7 * dt;
    p.p.addScaledVector(p.v, dt);
    if (p.p.y < -0.86) {
      p.p.y = -0.86;
      p.v.y *= -0.25;
      p.v.x *= 0.6;
      p.v.z *= 0.6;
      p.av.multiplyScalar(0.5);
    }
    p.r.x += p.av.x * dt;
    p.r.y += p.av.y * dt;
    p.r.z += p.av.z * dt;
    const k = p.life <= 0 ? 0 : Math.min(1, p.life / 0.5) * p.s;
    dummy.position.copy(p.p);
    dummy.rotation.copy(p.r);
    dummy.scale.set(k, p.flat ? k * 0.25 : k * 0.8, k * 0.85);
    dummy.updateMatrix();
    parts.setMatrixAt(i, dummy.matrix);
  }
  parts.instanceMatrix.needsUpdate = true;
}

export { dummy, shell, spawn, updShells, updParts };
