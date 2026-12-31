// ABOUTME: The live figures of the spectral methods for data page, on JSXGraph: the figures of data-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="data-planes".

import { FIGURES } from './data-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('data-planes', FIGURES);
