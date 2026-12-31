// ABOUTME: The live figures of the page on algebraic curves, on JSXGraph: the figures of curve-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="curve-planes".

import { FIGURES } from './curve-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('curve-planes', FIGURES);
