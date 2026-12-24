import * as T from '../lib/three.js';
import { rnd } from '../lib/util.js';
import { dummy } from './particles.js';
import { scene } from './scene.js';

// petals that blow away in the wind
const PET = [],
  PETMAX = 72;
let petMesh = null,
  petT = 0;
function petals() {
  if (petMesh) return petMesh;
  const g = new T.CircleGeometry(1, 12),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setXYZ(i, x * 0.03, y * 0.045, x * x * 0.014 + (y > 0 ? y * y * 0.006 : 0));
  }
  g.computeVertexNormals();
  petMesh = new T.InstancedMesh(g, new T.MeshPhysicalMaterial({ side: T.DoubleSide, roughness: 0.5, clearcoat: 0.2 }), PETMAX);
  petMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  petMesh.frustumCulled = false;
  const z = new T.Matrix4().makeScale(0, 0, 0),
    w = new T.Color(1, 1, 1);
  for (let i = 0; i < PETMAX; i++) {
    PET.push({ life: 0, p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), av: new T.Vector3() });
    petMesh.setMatrixAt(i, z);
    petMesh.setColorAt(i, w);
  }
  scene.add(petMesh);
  return petMesh;
}
function emitPetal(pos, col) {
  petals();
  const i = PET.findIndex((q) => q.life <= 0);
  if (i < 0) return;
  const q = PET[i];
  q.p.copy(pos);
  q.v.set(rnd(0.15, 0.45), rnd(0.3, 0.65), rnd(-0.25, 0.25));
  q.life = rnd(2.8, 4);
  q.age = 0;
  q.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  q.av.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6));
  petMesh.setColorAt(i, col.clone().multiplyScalar(rnd(0.9, 1.05)));
  petMesh.instanceColor.needsUpdate = true;
}
function updPetals(dt) {
  if (!petMesh) return;
  petT += dt;
  let any = false;
  for (let i = 0; i < PETMAX; i++) {
    const q = PET[i];
    if (q.life <= 0) continue;
    any = true;
    q.life -= dt;
    q.age += dt;
    const wind = 0.5 + 0.3 * Math.sin(petT * 0.9 + i * 0.3);
    q.v.x += (wind - q.v.x) * 1.1 * dt;
    q.v.z += (Math.sin(petT * 1.3 + i) * 0.18 - q.v.z) * dt;
    q.v.y = Math.max(q.v.y - 1.3 * dt, -0.26) + Math.sin(petT * 6 + i) * 0.015;
    q.p.addScaledVector(q.v, dt);
    if (q.p.y < -0.84) {
      q.p.y = -0.84;
      q.v.set(0, 0, 0);
      q.av.set(0, 0, 0);
      q.life = Math.min(q.life, 0.6);
    }
    q.r.x += q.av.x * dt;
    q.r.y += q.av.y * dt;
    q.r.z += q.av.z * dt;
    const k = q.life <= 0 ? 0 : Math.min(1, q.life / 0.6, q.age / 0.12);
    dummy.position.copy(q.p);
    dummy.rotation.copy(q.r);
    dummy.scale.setScalar(k);
    dummy.updateMatrix();
    petMesh.setMatrixAt(i, dummy.matrix);
  }
  if (any || petMesh.userData.live) petMesh.instanceMatrix.needsUpdate = true;
  petMesh.userData.live = any;
}

export { emitPetal, updPetals };
