// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of chow-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="chow-planes".

import { FIGURES } from './chow-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('chow-planes', FIGURES);
