// ABOUTME: The live figures of the page on Kalman filtering, on JSXGraph: the figures of estimate-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="estimate-planes".

import { FIGURES } from './estimate-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('estimate-planes', FIGURES);
