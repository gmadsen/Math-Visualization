// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of liealg-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="liealg-planes".

import { FIGURES } from './liealg-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('liealg-planes', FIGURES);
