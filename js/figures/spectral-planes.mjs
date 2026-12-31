// ABOUTME: The live figures of the spectral graph theory page, on JSXGraph: the figures of spectral-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="spectral-planes".

import { FIGURES } from './spectral-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('spectral-planes', FIGURES);
