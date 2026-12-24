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
import { restore, select } from './game/select.js';
import { stageState } from './game/state.js';
import { fitStage } from './render/scene.js';
import { listen } from './ui/input.js';
import { buildUI } from './ui/shelf.js';

const $ = (s) => document.querySelector(s);

buildUI();
listen();
restore((i) => {
  select(i);
  fitStage();
  start();
});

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
