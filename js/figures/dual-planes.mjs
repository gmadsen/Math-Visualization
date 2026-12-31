// ABOUTME: The live figures of the page on mirror symmetry, on JSXGraph: the figures of dual-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="dual-planes".

import { FIGURES } from './dual-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('dual-planes', FIGURES);
