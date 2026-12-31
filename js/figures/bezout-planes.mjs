// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of bezout-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="bezout-planes".

import { FIGURES } from './bezout-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('bezout-planes', FIGURES);
