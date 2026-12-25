// a short message that pops up over the toy and goes away by itself
const el = /** @type {HTMLElement} */ (document.querySelector('#toast'));
let timer = 0;
export function toast(text, secs = 1.6) {
  if (!el) return;
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.remove('show'), secs * 1000);
}
export const tellLayers = (n) => toast(n === 1 ? '1 layer' : `${n} layers`, 1.3);
