// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of bundle-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="bundle-planes".

import { FIGURES } from './bundle-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('bundle-planes', FIGURES);
