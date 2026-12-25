// one sheet that slides up over the game, for the collection book, the maker and relax mode
const el = /** @type {HTMLElement} */ (document.querySelector('#panel'));
const box = /** @type {HTMLElement} */ (el.querySelector('.sheet'));
let closed = null;
let before = null;

/** @param {string} title @param {string} html @param {() => void} [onClose] */
export function openPanel(title, html, onClose) {
  before = document.activeElement;
  box.innerHTML = `<header><h2>${title}</h2><button class="shut" aria-label="Close">&times;</button></header><div class="inside">${html}</div>`;
  box.setAttribute('aria-label', title);
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('up'));
  closed = onClose || null;
  /** @type {HTMLElement} */ (box.querySelector('.shut')).focus({ preventScroll: true });
  return box;
}
export function closePanel() {
  if (el.hidden) return;
  el.classList.remove('up');
  setTimeout(() => (el.hidden = true), 220);
  closed?.();
  closed = null;
  before?.focus?.({ preventScroll: true });
}
el.addEventListener('click', (e) => {
  const t = /** @type {HTMLElement} */ (e.target);
  if (t === el || t.closest('.shut')) closePanel();
});
addEventListener('keydown', (e) => e.key === 'Escape' && closePanel());
