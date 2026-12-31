// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of harmonic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="harmonic-planes".

import { FIGURES } from './harmonic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('harmonic-planes', FIGURES);
