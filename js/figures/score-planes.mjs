// ABOUTME: The live figures of the diffusion models page, on JSXGraph: the figures of score-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="score-planes".

import { FIGURES } from './score-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('score-planes', FIGURES);
