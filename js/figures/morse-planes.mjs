// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of morse-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="morse-planes".

import { FIGURES } from './morse-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('morse-planes', FIGURES);
