// ABOUTME: The live figures of the page on zeta values, on JSXGraph: the figures of zeta-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="zeta-planes".

import { FIGURES } from './zeta-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('zeta-planes', FIGURES);
