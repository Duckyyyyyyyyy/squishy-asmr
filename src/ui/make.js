// Make your own squishy: pick its parts and watch it change on the stage; keep it, or send it to somebody as a link.
import { keep, score } from '../game/score.js';
import { addMade, dropMade, select } from '../game/select.js';
import { choice } from '../game/state.js';
import { SQ } from '../toys/index.js';
import { cleanName, COLOURS, FACES, FEELS, fromCode, PATTERNS, SHAPES, toCode, TOPS } from '../toys/made.js';
import { closePanel, openPanel } from './panel.js';
import { toast } from './toast.js';

const names = (list) => list.map((x) => (Array.isArray(x) ? x[0] : x));
const ROWS = [
  ['Shape', names(SHAPES)],
  ['Colour', COLOURS],
  ['Second colour', COLOURS],
  ['Pattern', PATTERNS],
  ['Face', FACES],
  ['On top', TOPS],
  ['Feel', names(FEELS)],
];
let picks = [1, 0, 10, 5, 1, 0, 1];
let name = '';
let timer = 0;

export const linkTo = (code) => `${location.origin}${location.pathname}#made=${code}`;

export function openMaker() {
  const old = SQ[choice.i].made && fromCode(SQ[choice.i].made);
  if (old) {
    picks = old.picks;
    name = old.name;
  }
  const from = SQ[choice.i].made ? 0 : choice.i;
  let kept = false;
  const box = openPanel(
    'Make your own',
    ROWS.map(
      ([label, options], r) =>
        `<fieldset><legend>${label}</legend><div class="opts">${options
          .map((o, k) =>
            o[0] === '#'
              ? `<button class="dot" data-r="${r}" data-k="${k}" style="background:${o}" aria-label="${label} ${k + 1}"></button>`
              : `<button data-r="${r}" data-k="${k}">${o}</button>`,
          )
          .join('')}</div></fieldset>`,
    ).join('') +
      `<label class="named">Name <input maxlength="18" placeholder="My squishy" autocomplete="off"></label>
      <div class="acts"><button id="luck">Surprise me</button><button id="send">Copy link</button><button id="keep" class="main">Keep it</button></div>`,
    () => {
      document.body.classList.remove('making');
      if (!kept && SQ[choice.i].made && !score.made.includes(SQ[choice.i].made)) select(from);
      dropMade();
    },
  );
  document.body.classList.add('making');
  const input = box.querySelector('input');
  input.value = name;
  const show = () => {
    for (const b of box.querySelectorAll('[data-r]')) {
      const { r, k } = /** @type {HTMLElement} */ (b).dataset;
      b.setAttribute('aria-pressed', String(picks[+r] === +k));
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => select(addMade(toCode(picks, name))), 60);
  };
  input.oninput = () => (name = cleanName(input.value));
  box.querySelector('.inside').addEventListener('click', async (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    if (b.dataset.r) {
      picks[+b.dataset.r] = +b.dataset.k;
      show();
    } else if (b.id === 'luck') {
      picks = ROWS.map(([, options]) => Math.floor(Math.random() * options.length));
      show();
    } else if (b.id === 'send') {
      const link = linkTo(toCode(picks, name));
      try {
        await navigator.clipboard.writeText(link);
        toast('Link copied');
      } catch {
        prompt('Copy this link', link);
      }
    } else if (b.id === 'keep') {
      kept = true;
      const code = toCode(picks, name);
      if (!score.made.includes(code)) score.made.push(code);
      if (score.made.length > 24) score.made.shift();
      keep();
      select(addMade(code));
      closePanel();
      toast(`${cleanName(name)} is on your shelf`);
    }
  });
  show();
}
