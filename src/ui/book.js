// The collection book: four stamps for every squishy, and how far off the special colours are.
import { select } from '../game/select.js';
import { score } from '../game/score.js';
import { SQ } from '../toys/index.js';
import { WAX } from '../toys/waxes.js';
import { closePanel, openPanel } from './panel.js';
import { portrait } from './portraits.js';

/** what earns each stamp: name, icon, and which list in the score it reads */
const STAMPS = [
  ['Squeezed', 'seen', '<path d="M5 12c0-4 3-7 7-7s7 3 7 7-3 7-7 7-7-3-7-7z"/>'],
  ['Coat cracked', 'waxed', '<path d="M13 3l-4 7 5 3-4 8"/>'],
  ['Popped', 'popped', '<path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M17.5 6.5l-2 2M8.5 15.5l-2 2"/>'],
  ['From a blind bag', 'bag', '<path d="M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2"/>'],
];
const has = (list, name) => !!score[list]?.[name];

export function openBook() {
  const toys = SQ.map((d, i) => ({ d, i })).filter(({ d }) => !d.hidden && !d.made);
  const got = toys.reduce((n, { d }) => n + STAMPS.filter(([, list]) => has(list, d.name)).length, 0);
  const next = WAX.filter((w) => w.after);
  const box = openPanel(
    'Collection book',
    `<p class="sum"><b>${got}</b> of ${toys.length * STAMPS.length} stamps <span class="bar"><i style="width:${(got / (toys.length * STAMPS.length)) * 100}%"></i></span></p>
    <ul class="key">${STAMPS.map(([n, , icon]) => `<li><svg viewBox="0 0 24 24">${icon}</svg>${n}</li>`).join('')}</ul>
    <h3>Special wax</h3>
    <ul class="special">${next
      .map((w) => {
        const done = Math.min(1, score.cracked / w.after);
        return `<li><i style="background:linear-gradient(135deg,${w.c},#fff9 48%,${w.c} 60%),${w.c}"></i><div><b>${w.n}</b><span class="bar"><i style="width:${done * 100}%"></i></span><small>${done < 1 ? `${score.cracked} of ${w.after} cracks` : 'Open'}</small></div></li>`;
      })
      .join('')}</ul>
    <h3>Squishies</h3>
    <div class="stamps">${toys
      .map(
        ({ d, i }) =>
          `<button data-i="${i}"><span class="th"></span><span class="nm">${d.name}</span><span class="dots">${STAMPS.map(
            ([n, list, icon]) =>
              `<svg viewBox="0 0 24 24" class="${has(list, d.name) ? 'got' : ''}" role="img" aria-label="${n}: ${has(list, d.name) ? 'yes' : 'not yet'}">${icon}</svg>`,
          ).join('')}</span></button>`,
      )
      .join('')}</div>`,
  );
  for (const b of box.querySelectorAll('.stamps button')) {
    const i = +(/** @type {HTMLElement} */ (b).dataset.i);
    portrait(i, b.querySelector('.th'), true);
    /** @type {HTMLElement} */ (b).onclick = () => {
      closePanel();
      select(i);
    };
  }
}
