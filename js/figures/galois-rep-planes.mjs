// ABOUTME: The live figures of the page on Galois representations, on JSXGraph: the figures of galois-rep-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="galois-rep-planes".

import { FIGURES } from './galois-rep-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('galois-rep-planes', FIGURES);
