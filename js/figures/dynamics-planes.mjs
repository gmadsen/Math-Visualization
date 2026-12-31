// ABOUTME: The live figures of the algebraic de Rham cohomology page, on JSXGraph: the figures of dynamics-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="dynamics-planes".

import { FIGURES } from './dynamics-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('dynamics-planes', FIGURES);
