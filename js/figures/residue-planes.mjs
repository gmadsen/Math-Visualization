// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of residue-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="residue-planes".

import { FIGURES } from './residue-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('residue-planes', FIGURES);
