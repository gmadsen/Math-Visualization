// ABOUTME: The live figures of the page on semigroups of operators, on JSXGraph: the figures of evolve-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="evolve-planes".

import { FIGURES } from './evolve-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('evolve-planes', FIGURES);
