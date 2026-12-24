// Opened with ?debug: puts the parts within reach of the console and of automated tests.
import { A } from './audio/player.js';
import { DSP } from './audio/dsp.js';
import { G, PR } from './audio/profiles.js';
import { choice, pointers, stageState } from './game/state.js';
import * as T from './lib/three.js';
import { Squishy } from './physics/squishy.js';
import { cam, cv, holder, R, scene, shadow } from './render/scene.js';
import { getSq, loadToy } from './toys/cache.js';
import { SQ } from './toys/index.js';

window.__d = { A, DSP, G, PR, choice, pointers, stageState, T, Squishy, cam, cv, holder, R, scene, shadow, getSq, loadToy, SQ };
