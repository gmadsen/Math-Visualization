// ABOUTME: The live figures of the page on simplicial complexes, on JSXGraph: the figures of simplex-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="simplex-planes".

import { FIGURES } from './simplex-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('simplex-planes', FIGURES);
