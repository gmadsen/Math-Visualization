// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of potential-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="potential-planes".

import { FIGURES } from './potential-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('potential-planes', FIGURES);
