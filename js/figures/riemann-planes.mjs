// ABOUTME: The live figures of the Riemann surfaces page, on JSXGraph: the figures of riemann-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="riemann-planes".

import { FIGURES } from './riemann-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('riemann-planes', FIGURES);
