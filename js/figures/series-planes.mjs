// ABOUTME: The live figures of the page on Brill–Noether theory, on JSXGraph: the figures of series-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="series-planes".

import { FIGURES } from './series-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('series-planes', FIGURES);
