// Starts the game. Where things are:
//   toys/     one file per squishy: its shape, colours and feel
//   physics/  how a squishy dents, stretches and springs back, and the water in the beach butter
//   render/   the stage, materials, fur, confetti
//   loaders/  reads the 3D files
//   audio/    the sounds: made in code (dsp), recorded (packs), and which toy uses what (profiles)
//   ui/       shelf, tools, fingers
//   game/     what is going on now, and the loop that runs it
import { A } from './audio/player.js';
import { start } from './game/loop.js';
import { putMadeOnShelf, restore, select } from './game/select.js';
import { keep, score } from './game/score.js';
import { fromCode } from './toys/made.js';
import { stageState } from './game/state.js';
import { arrive } from './game/visits.js';
import { SQ } from './toys/index.js';
import { fitStage } from './render/scene.js';
import { listen } from './ui/input.js';
import { buildUI } from './ui/shelf.js';

const $ = (s) => document.querySelector(s);

// a squishy somebody sent as a link
const sent = /^#made=(.+)$/.exec(location.hash)?.[1];
if (fromCode(sent) && !score.made.includes(sent)) {
  score.made.push(sent);
  keep();
}
putMadeOnShelf();
buildUI();
listen();
restore((i) => {
  select(fromCode(sent) ? SQ.findIndex((d) => d.made === sent) : i);
  fitStage();
  start();
});

arrive();
document.body.dataset.ready = '1';
$('#load').textContent = 'Ready.';
$('#go').disabled = false;
$('#go').onclick = () => {
  A.init();
  stageState.started = true;
  $('#start').hidden = true;
  document.body.classList.add('on');
  A.boing();
};

const asked = new URLSearchParams(location.search);
if (asked.has('debug')) import('./debug.js');
if (asked.has('portraits')) import('./ui/portrait-sheet.js');
