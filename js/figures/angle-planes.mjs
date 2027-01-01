// ABOUTME: The live figures of the page on conformal and CR geometry, on JSXGraph: the figures of angle-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="angle-planes".

import { FIGURES } from './angle-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('angle-planes', FIGURES);
