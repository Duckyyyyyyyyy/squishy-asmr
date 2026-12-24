// Everything round the stage: the shelf of toys, the tools, the wax tray, the names and hints.
import { A } from '../audio/player.js';
import { startDip } from '../game/phases.js';
import { pickWax, select, setMode } from '../game/select.js';
import { choice, stageState as S } from '../game/state.js';
import { stage } from '../render/scene.js';
import { SQ } from '../toys/index.js';
import { WAX } from '../toys/waxes.js';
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

export function buildUI() {
  $('#picks').innerHTML = SQ.map(
    (d, i) =>
      `<button class="pick" data-i="${i}" aria-pressed="false"><span class="th">${swatch(d.sw)}</span><span class="nm">${d.name}</span></button>`,
  ).join('');
  SQ.forEach((d, i) => portrait(i, pickButton(i).querySelector('.th')));
  $('#count').textContent = $('#howmany').textContent = SQ.length;
  $('#modes').innerHTML = MODES.map(
    ([k, label, paths]) =>
      `<button data-m="${k}" aria-pressed="false" aria-label="${label}">${svg(paths)}<span>${label}</span></button>`,
  ).join('');
  $('#waxbar').innerHTML =
    WAX.map(
      (w, i) =>
        `<button class="wc" data-w="${i}" aria-label="${w.n} wax" aria-pressed="false" style="background:${w.c}"></button>`,
    ).join('') +
    '<span class="gap"></span><button class="act main" id="dip" aria-label="Dip in wax">Dip</button><button class="act" id="peel" aria-label="Peel the wax off">Peel</button>';

  $('#picks').onclick = (e) => {
    const b = e.target.closest('.pick');
    if (!b) return;
    select(+b.dataset.i);
    if (shelfOpen()) openShelf(false);
  };
  // where the shelf still scrolls sideways, a mouse wheel scrolls it too
  for (const row of [$('#picks'), $('#waxbar')])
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
    if (b.dataset.w !== undefined) pickWax(+b.dataset.w);
    else if (b.id === 'dip') startDip();
    else if (b.id === 'peel' && S.cur) {
      S.cur.shedAll(0.7);
      A.peel();
    }
  };
  $('#snd').onclick = () => {
    A.setOn(!A.on);
    syncUI();
  };
}

const pickButton = (i) => $(`.pick[data-i="${i}"]`);
const shelfOpen = () => $('#shelf').classList.contains('open');

function openShelf(on) {
  $('#shelf').classList.toggle('open', on);
  $('#app').classList.toggle('browsing', on);
  $('#more').textContent = on ? 'Show less' : 'See all';
  $('#more').setAttribute('aria-expanded', on);
  $('.pick[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function markLoading(i, on) {
  pickButton(i).classList.toggle('loading', on);
  $('#note').textContent = on ? `Loading ${SQ[i].name}…` : SQ[choice.i].note;
}

export const markHintUsed = () => hint.classList.add('used');
export const clearHintUsed = () => hint.classList.remove('used');

export function syncUI() {
  const d = SQ[choice.i];
  for (const b of all('.pick')) press(b, +b.dataset.i === choice.i);
  for (const b of all('#modes button')) press(b, b.dataset.m === choice.mode);
  for (const b of all('.wc')) press(b, +b.dataset.w === choice.wax);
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
  keepInView(pickButton(choice.i));
}

function keepInView(b) {
  const row = $('#picks');
  const r = b.getBoundingClientRect();
  const q = row.getBoundingClientRect();
  if (row.scrollWidth > row.clientWidth + 2 && (r.left < q.left || r.right > q.right))
    row.scrollTo({ left: b.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
}
