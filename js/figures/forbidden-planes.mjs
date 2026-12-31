// ABOUTME: The live figures of the page on extremal combinatorics, on JSXGraph: the figures of forbidden-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="forbidden-planes".

import { FIGURES } from './forbidden-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('forbidden-planes', FIGURES);
