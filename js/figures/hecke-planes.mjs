// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of hecke-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="hecke-planes".

import { FIGURES } from './hecke-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('hecke-planes', FIGURES);
