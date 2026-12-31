// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of fixpoint-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="fixpoint-planes".

import { FIGURES } from './fixpoint-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('fixpoint-planes', FIGURES);
