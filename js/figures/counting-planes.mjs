// ABOUTME: The live figures of the page on enumerative combinatorics, on JSXGraph: the figures of counting-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="counting-planes".

import { FIGURES } from './counting-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('counting-planes', FIGURES);
