// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of height-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="height-planes".

import { FIGURES } from './height-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('height-planes', FIGURES);
