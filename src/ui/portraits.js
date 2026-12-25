// The little pictures on the shelf. They come ready-made in one image (assets/portraits.webp), so opening the
// game does not have to build every toy. A toy that is not in that image yet gets its picture drawn here, once
// it has been made: straight away if it is only code, or after its file has been fetched because someone picked it.
// To put new toys in the image, open the page with ?portraits and save what it shows (see README).
import * as T from '../lib/three.js';
import { cv, R, scene, stage } from '../render/scene.js';
import { getSq, isMade, needsFile } from '../toys/cache.js';
import { SQ } from '../toys/index.js';
import { PORTRAITS, PORTRAIT_COLUMNS } from './portrait-list.js';

const SIZE = 72; // on screen; twice that in the image

/** toy number -> the canvas its picture goes in @type {Map<number, any>} */
export const missing = new Map();

/** @param {number} i @param {Element} holder @param {boolean} [copy] a second picture of the same toy, for the book */
export function portrait(i, holder, copy = false) {
  const at = PORTRAITS.indexOf(SQ[i].name);
  if (at < 0) {
    holder.insertAdjacentHTML('beforeend', `<canvas width="${SIZE * 2}" height="${SIZE * 2}" aria-hidden="true"></canvas>`);
    if (!copy) missing.set(i, holder.lastElementChild);
    else {
      const on = /** @type {HTMLCanvasElement} */ (document.querySelector(`.pick[data-i="${i}"] .th.ready canvas`));
      if (on) /** @type {HTMLCanvasElement} */ (holder.lastElementChild).getContext('2d').drawImage(on, 0, 0);
    }
    return;
  }
  const rows = Math.ceil(PORTRAITS.length / PORTRAIT_COLUMNS);
  const x = ((at % PORTRAIT_COLUMNS) / (PORTRAIT_COLUMNS - 1)) * 100;
  const y = (Math.floor(at / PORTRAIT_COLUMNS) / Math.max(1, rows - 1)) * 100;
  holder.insertAdjacentHTML(
    'beforeend',
    `<b class="pic" style="background-size:${PORTRAIT_COLUMNS * 100}% ${rows * 100}%;background-position:${x}% ${y}%"></b>`,
  );
  holder.classList.add('ready');
}

// called every frame; draws at most one, and only every other frame
let odd = false;
export function drawMissing() {
  odd = !odd;
  if (!missing.size || odd) return;
  for (const [i, canvas] of missing) {
    if (needsFile(SQ[i]) || (SQ[i].ready && !isMade(i))) continue;
    missing.delete(i);
    try {
      draw(i, canvas);
      canvas.parentNode.classList.add('ready');
    } catch (e) {
      console.warn('portrait', SQ[i].name, e);
    }
    return;
  }
}

let studio = null;
function makeStudio() {
  const s = new T.Scene();
  const turn = new T.Group();
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 60);
  s.environment = scene.environment;
  for (const o of scene.children) if (o instanceof T.Light) s.add(o.clone());
  s.add(turn);
  return { s, turn, camera };
}

/** @param {number} i @param {HTMLCanvasElement} canvas */
export function draw(i, canvas) {
  studio ??= makeStudio();
  const { s, turn, camera } = studio;
  const { group } = getSq(i);
  const was = { parent: group.parent, scale: group.scale.x, visible: group.visible };
  group.scale.setScalar(1);
  group.visible = true;
  turn.add(group);
  turn.rotation.set(SQ[i].pitch * 0.8 + 0.2, SQ[i].yaw, 0);
  turn.updateMatrixWorld(true);
  const ball = new T.Box3().setFromObject(group).getBoundingSphere(new T.Sphere());
  const far = (ball.radius / Math.sin(T.MathUtils.degToRad(14))) * 0.98;
  camera.position.set(ball.center.x, ball.center.y + far * 0.12, ball.center.z + far);
  camera.lookAt(ball.center);

  const n = Math.round(SIZE * R.getPixelRatio());
  R.setViewport(0, 0, SIZE, SIZE);
  R.setScissor(0, 0, SIZE, SIZE);
  R.setScissorTest(true);
  R.clear();
  R.render(s, camera);
  R.setScissorTest(false);
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(cv, 0, cv.height - n, n, n, 0, 0, canvas.width, canvas.height);
  R.setViewport(0, 0, stage.clientWidth, stage.clientHeight);

  turn.remove(group);
  // measuring left boxes behind that no longer fit once the toy is squeezed
  group.traverse((o) => o.geometry && (o.geometry.boundingBox = null));
  was.parent?.add(group);
  group.scale.setScalar(was.scale);
  group.visible = was.visible;
}
