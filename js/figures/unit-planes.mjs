// ABOUTME: The live figures of the page on the unit theorem of Dirichlet, on JSXGraph: the figures of unit-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="unit-planes".

import { FIGURES } from './unit-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('unit-planes', FIGURES);
