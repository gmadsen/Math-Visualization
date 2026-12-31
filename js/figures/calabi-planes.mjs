// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of calabi-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="calabi-planes".

import { FIGURES } from './calabi-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('calabi-planes', FIGURES);
