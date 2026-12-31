// ABOUTME: The live figures of the page on knot polynomials, on JSXGraph: the figures of knot-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="knot-planes".

import { FIGURES } from './knot-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('knot-planes', FIGURES);
