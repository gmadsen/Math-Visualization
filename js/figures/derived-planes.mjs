// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of derived-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="derived-planes".

import { FIGURES } from './derived-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('derived-planes', FIGURES);
