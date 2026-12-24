// Opened with ?portraits: draws every toy on the shelf into one image and offers it for saving,
// with the list of names that goes into portrait-list.js.
import { loadToy } from '../toys/cache.js';
import { SQ } from '../toys/index.js';
import { PORTRAIT_COLUMNS as COLUMNS } from './portrait-list.js';
import { draw } from './portraits.js';

const SIZE = 144;
const sheet = document.createElement('canvas');
sheet.width = SIZE * COLUMNS;
sheet.height = SIZE * Math.ceil(SQ.length / COLUMNS);
const one = document.createElement('canvas');
one.width = one.height = SIZE;

for (const [i, def] of SQ.entries()) {
  await loadToy(def);
  draw(i, one); // once to start its pictures loading
  await new Promise((done) => setTimeout(done, 400));
  draw(i, one);
  sheet.getContext('2d').drawImage(one, (i % COLUMNS) * SIZE, Math.floor(i / COLUMNS) * SIZE);
}

const image = sheet.toDataURL('image/webp', 0.9);
const list = `// made by opening the page with ?portraits; the order matches assets/portraits.webp
export const PORTRAIT_COLUMNS = ${COLUMNS};
export const PORTRAITS = [
${SQ.map((d) => `  ${JSON.stringify(d.name).replace(/"/g, "'")},`).join('\n')}
];
`;
document.body.innerHTML = `<div style="overflow:auto;height:100vh;padding:20px;box-sizing:border-box">
<p><a download="portraits.webp" href="${image}">Save as assets/portraits.webp</a>, then put this in src/ui/portrait-list.js:</p>
<pre style="user-select:text">${list}</pre><img id="sheet" src="${image}" alt="All portraits"></div>`;
window.__portraits = { image, list };
