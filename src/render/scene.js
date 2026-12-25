import * as T from '../lib/three.js';
import { C } from '../lib/util.js';

/** @type {HTMLCanvasElement} */
const cv = document.querySelector('#c');
/** @type {HTMLElement} */
const stage = document.querySelector('#stage');
const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
R.outputColorSpace = T.SRGBColorSpace;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(35, 1, 0.1, 50);
{
  // soft studio environment for glossy highlights
  const es = new T.Scene(),
    sg = new T.SphereGeometry(10, 32, 16),
    cols = [],
    p = sg.attributes.position.array,
    top = C('#ffffff'),
    mid = C('#ffeedd'),
    bot = C('#7d6f66');
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1] / 10,
      c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, -y);
    cols.push(c.r, c.g, c.b);
  }
  sg.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  es.add(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const box = (x, y, z, w, h, s) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(s, s, s), side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    es.add(m);
  };
  box(4, 6, 5, 5, 4, 5);
  box(-6, 3, -3, 3, 5, 2.5);
  box(0, -2, 7, 8, 1, 1.2);
  const pm = new T.PMREMGenerator(R);
  scene.environment = pm.fromScene(es, 0.03).texture;
  pm.dispose();
}
scene.add(new T.HemisphereLight(0xffffff, 0x9c8670, 0.35 * Math.PI));
const key = new T.DirectionalLight(0xffffff, 1.1 * Math.PI);
key.position.set(2.5, 4, 3);
// only loose sheets of wax cast shadows, on the toy and on each other
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.intensity = 0.62;
key.shadow.radius = 2.5;
key.shadow.bias = -0.0014;
key.shadow.normalBias = 0.004;
Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 2, far: 9 });
scene.add(key);
const rim = new T.DirectionalLight(0xfff0e0, 0.5 * Math.PI);
rim.position.set(-3, 2, -3);
scene.add(rim);
const holder = new T.Group();
scene.add(holder);
// blob shadow
const shTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(40,25,10,.38)');
  gr.addColorStop(1, 'rgba(40,25,10,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
})();
const shadow = new T.Mesh(
  new T.PlaneGeometry(2.6, 2.6),
  new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = -0.86;
scene.add(shadow);
// wax pot for dipping
const pot = new T.Group();
{
  const body = new T.Mesh(
    new T.CylinderGeometry(1.45, 1.25, 1.25, 56, 1, true),
    new T.MeshPhysicalMaterial({ color: C('#f4efe8'), roughness: 0.3, clearcoat: 0.6, side: T.DoubleSide }),
  );
  const base = new T.Mesh(new T.CircleGeometry(1.25, 48), body.material);
  base.rotation.x = -Math.PI / 2;
  base.position.y = -0.62;
  const liq = new T.Mesh(
    new T.CircleGeometry(1.4, 56),
    new T.MeshPhysicalMaterial({ color: C('#ff7fa8'), roughness: 0.12, clearcoat: 1 }),
  );
  liq.rotation.x = -Math.PI / 2;
  liq.position.y = 0.45;
  pot.add(body, base, liq);
  pot.userData.liquid = liq.material;
  pot.position.y = -5;
  pot.visible = false;
  scene.add(pot);
}

// fit the drawing to the space it has, and step back on narrow screens
function fitStage() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  R.setSize(w, h, false);
  cam.aspect = w / h;
  const tanH = Math.tan(T.MathUtils.degToRad(17.5)) * cam.aspect,
    dist = Math.max(4.4, 1.3 / tanH);
  cam.position.set(0, dist * 0.36, dist);
  cam.lookAt(0, -0.12, 0);
  cam.updateProjectionMatrix();
}
new ResizeObserver(fitStage).observe(stage);

// materials that ask for more or less of the studio light than usual have to be given it directly
function giveStudioLight(root) {
  root.traverse((o) => {
    for (const m of [o.material].flat())
      if (m && m.envMapIntensity !== undefined && m.envMapIntensity !== 1) m.envMap = scene.environment;
  });
}

export { shTex as shadowMap, giveStudioLight, fitStage, scene, R, cam, holder, shadow, pot, cv, stage };
