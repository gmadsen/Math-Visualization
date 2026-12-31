// ABOUTME: The live figures of the page on the Sato–Tate law, on JSXGraph: the figures of trace-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="trace-planes".

import { FIGURES } from './trace-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('trace-planes', FIGURES);
