// ABOUTME: The live figures of the page on quantum information, on JSXGraph: the figures of qubit-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="qubit-planes".

import { FIGURES } from './qubit-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('qubit-planes', FIGURES);
