// ABOUTME: The live figures of the Galois theory page, on JSXGraph: the figures of galois-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="galois-planes".

import { FIGURES } from './galois-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('galois-planes', FIGURES);
