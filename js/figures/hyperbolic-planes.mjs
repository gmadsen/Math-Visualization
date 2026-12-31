// ABOUTME: The live figures of the upper half-plane page, on JSXGraph: the figures of hyperbolic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="hyperbolic-planes".

import { FIGURES } from './hyperbolic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('hyperbolic-planes', FIGURES);
