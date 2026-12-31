// ABOUTME: The live figures of the page on the functor of points, on JSXGraph: the figures of probe-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="probe-planes".

import { FIGURES } from './probe-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('probe-planes', FIGURES);
