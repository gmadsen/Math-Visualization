// ABOUTME: The live figures of the page on Gröbner bases, on JSXGraph: the figures of staircase-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="staircase-planes".

import { FIGURES } from './staircase-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('staircase-planes', FIGURES);
