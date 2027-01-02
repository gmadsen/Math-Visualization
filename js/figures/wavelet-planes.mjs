// ABOUTME: The live figures of the page on wavelets, on JSXGraph: the figures of wavelet-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="wavelet-planes".

import { FIGURES } from './wavelet-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('wavelet-planes', FIGURES);
