// Everything round the stage: the shelf of toys, the tools, the wax tray, the names and hints.
import { A } from '../audio/player.js';
import { startDip } from '../game/phases.js';
import { pickWax, select, setLayers, setMode } from '../game/select.js';
import { choice, stageState as S } from '../game/state.js';
import { stage } from '../render/scene.js';
import { SQ } from '../toys/index.js';
import { KINDS, WAX } from '../toys/waxes.js';
import { score } from '../game/score.js';
import { toast } from './toast.js';
import { fillBag } from '../game/bag.js';
import { startRelax, stopRelax } from '../game/relax.js';
import { openBook } from './book.js';
import { openMaker } from './make.js';
import { closePanel, openPanel } from './panel.js';
import { HINTS, MODES, SOUND_ICON } from './text.js';
import { portrait } from './portraits.js';

/** @returns {any} */
const $ = (s) => document.querySelector(s);
/** @returns {NodeListOf<HTMLElement>} */
const all = (s) => document.querySelectorAll(s);
const press = (b, on) => b.setAttribute('aria-pressed', String(on));
const hint = $('#hint');

const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
/** @param {string[]} colours */
const swatch = ([a, b]) => `<i style="background:linear-gradient(135deg,${a} 58%,${b} 58%)"></i>`;

const KIND_LOOK = {
  wax: 'linear-gradient(135deg,#ff9fbe,#fff3f0)',
  choc: 'linear-gradient(135deg,#8a5230,#3a1d12)',
  sugar: 'linear-gradient(135deg,#ffd9a0,#e8862c)',
  glue: 'linear-gradient(135deg,#ffffff,#bfe9f2)',
  sand: 'linear-gradient(135deg,#ecd29c,#c79a58)',
};

// everything on the shelf, made ones included
export function fillShelf() {
  $('#picks').innerHTML = SQ.map((d, i) =>
    d.hidden
      ? ''
      : `<button class="pick" data-i="${i}" aria-pressed="false"><span class="th">${swatch(d.sw)}</span><span class="nm"></span></button>`,
  ).join('');
  SQ.forEach((d, i) => {
    if (d.hidden) return;
    const b = pickButton(i);
    b.querySelector('.nm').textContent = d.name;
    portrait(i, b.querySelector('.th'));
  });
  $('#count').textContent = SQ.filter((d) => !d.hidden).length;
  $('#howmany').textContent = SQ.filter((d) => !d.hidden && !d.made).length;
}

export function buildUI() {
  fillShelf();
  $('#modes').innerHTML = MODES.map(
    ([k, label, paths]) =>
      `<button data-m="${k}" aria-pressed="false" aria-label="${label}">${svg(paths)}<span>${label}</span></button>`,
  ).join('');
  $('#waxbar').innerHTML =
    `<button id="kind" aria-label="Change what it is coated in"></button><div id="colours"></div>` +
    `<div class="step" role="group" aria-label="Layers"><button id="less" aria-label="Fewer layers">&minus;</button><b id="layers" aria-live="polite"></b><button id="extra" aria-label="More layers">+</button></div>` +
    `<button class="act main" id="dip">Dip</button><button class="act" id="peel" aria-label="Peel the coat off">Peel</button>`;

  $('#picks').onclick = (e) => {
    const b = e.target.closest('.pick');
    if (!b) return;
    select(+b.dataset.i);
    if (shelfOpen()) openShelf(false);
  };
  // where the shelf still scrolls sideways, a mouse wheel scrolls it too
  for (const row of [$('#picks'), $('#colours'), $('#modes')])
    row.addEventListener(
      'wheel',
      (e) => {
        if (row.scrollWidth <= row.clientWidth + 2 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        row.scrollLeft += e.deltaY;
        e.preventDefault();
      },
      { passive: false },
    );
  $('#more').onclick = () => openShelf(!shelfOpen());
  $('#modes').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) setMode(b.dataset.m);
  };
  $('#waxbar').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.w !== undefined) {
      const w = WAX[+b.dataset.w];
      const left = (w.after || 0) - score.cracked;
      if (left > 0) toast(`${w.n} opens after ${left} more cracks`, 2.2);
      else pickWax(+b.dataset.w);
    } else if (b.id === 'kind') nextKind();
    else if (b.id === 'less') setLayers(choice.layers - 1);
    else if (b.id === 'extra') setLayers(choice.layers + 1);
    else if (b.id === 'dip') startDip();
    else if (b.id === 'peel' && S.cur?.waxAvg > 0.01) {
      S.cur.shedAll(0.7);
      A.peel();
    }
  };
  $('#extras').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (shelfOpen()) openShelf(false);
    if (b.dataset.x === 'bag') {
      select(fillBag());
      setMode('squeeze');
      toast('Crack it open!');
    } else if (b.dataset.x === 'make') openMaker();
    else if (b.dataset.x === 'book') openBook();
    else openRelax();
  };
  $('#awake').onclick = stopRelax;
  $('#snd').onclick = () => {
    A.setOn(!A.on);
    syncUI();
  };
}

const pickButton = (i) => $(`.pick[data-i="${i}"]`);
const shelfOpen = () => $('#shelf').classList.contains('open');

function openRelax() {
  const box = openPanel(
    'Relax',
    `<p>Sit back. The game plays itself with slow squeezes and soft sounds, dims the screen, then fades out.</p>
    <div class="acts">${[10, 20, 30, 60].map((m) => `<button data-min="${m}">${m} min</button>`).join('')}</div>`,
  );
  /** @type {HTMLElement} */ (box.querySelector('.acts')).onclick = (e) => {
    const min = /** @type {HTMLElement} */ (e.target).dataset.min;
    if (!min) return;
    closePanel();
    startRelax(+min);
  };
}

function openShelf(on) {
  $('#shelf').classList.toggle('open', on);
  $('#app').classList.toggle('browsing', on);
  $('#more').textContent = on ? 'Show less' : 'See all';
  $('#more').setAttribute('aria-expanded', on);
  $('.pick[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function markLoading(i, on) {
  pickButton(i)?.classList.toggle('loading', on);
  $('#note').textContent = on ? `Loading ${SQ[i].name}…` : SQ[choice.i].note;
}

export const markHintUsed = () => hint.classList.add('used');
export const clearHintUsed = () => hint.classList.remove('used');

export function syncUI() {
  const d = SQ[choice.i];
  if (!d) return;
  for (const b of all('.pick')) press(b, +b.dataset.i === choice.i);
  for (const b of all('#modes button')) press(b, b.dataset.m === choice.mode);
  showColours();
  $('#waxbar').hidden = choice.mode !== 'wax';
  stage.classList.toggle('waxing', choice.mode === 'wax');
  press($('#snd'), A.on);
  $('#snd svg').innerHTML = A.on ? SOUND_ICON.on : SOUND_ICON.off;
  $('#snd').title = A.on ? 'Sound is on' : 'Sound is off';
  $('#snd .vh').textContent = A.on ? 'Sound on' : 'Sound off';
  hint.textContent = HINTS[choice.mode];
  $('#name').textContent = d.name;
  $('#note').textContent = d.note;
  document.documentElement.style.setProperty('--sq', d.sq);
  $('meta[name=theme-color]').content = d.sq;
  if (!d.hidden) keepInView(pickButton(choice.i));
  keepInView($(`#modes [data-m=${choice.mode}]`), $('#modes'));
}

// the colours of one kind of coat; a padlock on the ones still to be opened
let shownKind = '';
let shownScore = -1;
function showColours() {
  const kind = WAX[choice.wax].k;
  const open = WAX.filter((w) => (w.after || 0) <= score.cracked).length;
  if (shownKind !== kind || shownScore !== open) {
    shownKind = kind;
    shownScore = open;
    $('#kind').innerHTML = `<i style="background:${KIND_LOOK[kind]}"></i><span>${KINDS[kind].n}</span>`;
    $('#colours').innerHTML = WAX.map((w, i) =>
      w.k !== kind
        ? ''
        : `<button class="wc${(w.after || 0) > score.cracked ? ' shut' : ''}" data-w="${i}" aria-label="${w.n}" aria-pressed="false" style="background:${w.glitter || w.metal ? `linear-gradient(135deg,${w.c},#fff8 45%,${w.c} 60%)` : ''};background-color:${w.c}"></button>`,
    ).join('');
  }
  for (const b of all('.wc')) press(b, +b.dataset.w === choice.wax);
  $('#layers').textContent = `×${choice.layers}`;
  $('#layers').title = `${choice.layers} layer${choice.layers > 1 ? 's' : ''} in one dip`;
}
function nextKind() {
  const all_ = Object.keys(KINDS).filter((k) => WAX.some((w) => w.k === k));
  const next = all_[(all_.indexOf(WAX[choice.wax].k) + 1) % all_.length];
  pickWax(WAX.findIndex((w) => w.k === next));
  toast(KINDS[next].n);
}

function keepInView(b, row = $('#picks')) {
  const r = b.getBoundingClientRect();
  const q = row.getBoundingClientRect();
  if (row.scrollWidth > row.clientWidth + 2 && (r.left < q.left || r.right > q.right))
    row.scrollTo({ left: b.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
}
