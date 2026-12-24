// the ring round your finger that fills up as a toy is about to pop
import { stage } from '../render/scene.js';

/** @type {HTMLElement} */
const ring = document.querySelector('#ring');

export function placeRing(e, fill) {
  const r = stage.getBoundingClientRect();
  ring.style.left = e.clientX - r.left + 'px';
  ring.style.top = e.clientY - r.top + 'px';
  fillRing(fill);
}
export const fillRing = (fill) => ring.style.setProperty('--p', fill);
export const showRing = () => (ring.style.opacity = '1');
export const hideRing = () => (ring.style.opacity = '0');
