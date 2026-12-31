// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of moduli-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="moduli-planes".

import { FIGURES } from './moduli-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('moduli-planes', FIGURES);
