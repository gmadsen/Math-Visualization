// ABOUTME: The live figures of the page on Galois cohomology, on JSXGraph: the figures of descent-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="descent-planes".

import { FIGURES } from './descent-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('descent-planes', FIGURES);
