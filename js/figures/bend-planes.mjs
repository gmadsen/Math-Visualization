// ABOUTME: The live figures of the page on differential geometry, on JSXGraph: the figures of bend-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="bend-planes".

import { FIGURES } from './bend-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('bend-planes', FIGURES);
