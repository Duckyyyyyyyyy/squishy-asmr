// The spoon, the rolling pin and the knife: small models that follow the finger and act out what the tool does.
import * as T from '../lib/three.js';
import { C } from '../lib/util.js';
import { cam, scene } from './scene.js';

const mat = (c, rough, metal = 0) =>
  new T.MeshPhysicalMaterial({ color: C(c), roughness: rough, metalness: metal, clearcoat: 0.3, clearcoatRoughness: 0.3 });
const wood = mat('#c98a52', 0.55);
const dark = mat('#8a5530', 0.5);
const steel = mat('#dfe5ec', 0.18, 0.85);
const pink = mat('#ff8fb3', 0.4);

// every tool is made with its working end at 0,0,0; y points away from the toy
function spoon() {
  const g = new T.Group();
  const bowl = new T.Mesh(new T.SphereGeometry(0.13, 28, 18), steel);
  bowl.scale.set(0.82, 0.34, 1.12);
  bowl.position.y = 0.045;
  const neck = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 0.5, 12), steel);
  neck.position.set(0, 0.12, 0.36);
  neck.rotation.x = Math.PI / 2 - 0.28;
  const grip = new T.Mesh(new T.CapsuleGeometry(0.036, 0.42, 6, 14), pink);
  grip.position.set(0, 0.24, 0.78);
  grip.rotation.x = Math.PI / 2 - 0.28;
  const all = new T.Group();
  all.add(bowl, neck, grip);
  all.scale.setScalar(1.5);
  g.add(all);
  return g;
}
function pin() {
  const g = new T.Group();
  const roll = new T.Group();
  const body = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 1.15, 36), wood);
  body.rotation.z = Math.PI / 2;
  roll.add(body);
  // rings, so you can see it turn
  for (let k = 0; k < 7; k++) {
    const line = new T.Mesh(new T.BoxGeometry(1.13, 0.004, 0.012), dark);
    const a = (k / 7) * Math.PI * 2;
    line.position.set(0, Math.cos(a) * 0.1495, Math.sin(a) * 0.1495);
    line.rotation.x = a;
    roll.add(line);
  }
  for (const s of [-1, 1]) {
    const end = new T.Mesh(new T.CapsuleGeometry(0.045, 0.16, 6, 14), dark);
    end.rotation.z = Math.PI / 2;
    end.position.x = s * 0.7;
    roll.add(end);
  }
  roll.position.y = 0.15;
  g.add(roll);
  g.userData.roll = roll;
  return g;
}
function knife() {
  const g = new T.Group();
  const s = new T.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.16, 0.02, 0.62, 0.02);
  s.lineTo(0.62, 0.16);
  s.lineTo(0.12, 0.16);
  s.quadraticCurveTo(0.02, 0.1, 0, 0);
  const blade = new T.Mesh(
    new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2 }),
    steel,
  );
  blade.position.z = -0.006;
  const grip = new T.Mesh(new T.CapsuleGeometry(0.052, 0.3, 6, 14), pink);
  grip.rotation.z = Math.PI / 2;
  grip.scale.z = 0.6;
  grip.position.set(0.84, 0.09, 0);
  const all = new T.Group();
  all.add(blade, grip);
  all.scale.setScalar(1.35);
  g.add(all);
  return g;
}

const made = {};
const MAKE = { tap: spoon, roll: pin, slice: knife };
const at = new T.Vector3();
const out = new T.Vector3();
const right = new T.Vector3();
const toMe = new T.Vector3();
const M = new T.Matrix4();
let shown = null;
let fade = 0;

/**
 * Put a tool to the toy. @param {string} mode @param {T.Vector3} p where, in the world @param {T.Vector3} n the way the toy faces there
 * @param {number} lift how far off it hovers @param {{ x: number, y: number }} moved how the finger moved, on the screen
 */
export function showTool(mode, p, n, lift, moved) {
  const make = MAKE[mode];
  if (!make) return;
  const g = (made[mode] ??= make());
  if (shown !== g) {
    if (shown) scene.remove(shown);
    scene.add((shown = g));
  }
  fade = 1;
  toMe.copy(cam.position).sub(p).normalize();
  out.copy(n);
  if (mode === 'roll') {
    right.set(1, 0, 0).addScaledVector(out, -out.x).normalize();
    g.userData.roll.rotation.x += (moved.y || 0) * 0.02;
  } else if (mode === 'tap') {
    // held from below, a little to the right
    right.set(1, 0, 0).addScaledVector(out, -out.x).normalize().applyAxisAngle(out, -0.5);
  } else {
    // the blade lies along the cut and leans back towards you
    out.lerp(toMe, 0.45).normalize();
    right.set(moved.x, -moved.y, 0);
    if (right.lengthSq() < 1e-4) right.copy(g.userData.last || right.set(1, 0.3, 0));
    (g.userData.last ??= new T.Vector3()).lerp(right.normalize(), 0.35);
    right.copy(g.userData.last).negate();
    // the handle stays towards your hand: down and to the right
    if (right.x - right.y < 0) right.negate();
    out.set(0.25, 0.75, 0.6).addScaledVector(right, -out.dot(right)).normalize();
    right.addScaledVector(out, -right.dot(out)).normalize();
  }
  at.copy(right).cross(out).normalize();
  M.makeBasis(right, out, at);
  g.quaternion.setFromRotationMatrix(M);
  g.position.copy(p).addScaledVector(n, lift);
  g.scale.setScalar(1);
}

// after the finger lets go it pulls away
export function restTool(dt, held) {
  if (!shown || held) return;
  fade -= dt * 5;
  if (fade <= 0) {
    scene.remove(shown);
    shown = null;
    return;
  }
  shown.position.addScaledVector(toMe, dt * 1.6);
  shown.scale.setScalar(Math.max(0.01, fade));
}
