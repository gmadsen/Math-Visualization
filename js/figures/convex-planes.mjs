// ABOUTME: The live figures of the page on convex optimization, on JSXGraph: the figures of convex-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="convex-planes".

import { FIGURES } from './convex-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('convex-planes', FIGURES);
