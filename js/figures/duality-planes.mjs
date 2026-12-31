// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of duality-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="duality-planes".

import { FIGURES } from './duality-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('duality-planes', FIGURES);
