// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of class-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="class-planes".

import { FIGURES } from './class-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('class-planes', FIGURES);
