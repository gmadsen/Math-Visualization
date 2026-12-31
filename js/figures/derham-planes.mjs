// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of derham-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="derham-planes".

import { FIGURES } from './derham-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('derham-planes', FIGURES);
