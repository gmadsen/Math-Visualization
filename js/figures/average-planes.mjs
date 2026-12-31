// ABOUTME: The live figures of the page on ergodic theory, on JSXGraph: the figures of average-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="average-planes".

import { FIGURES } from './average-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('average-planes', FIGURES);
