// ABOUTME: The live figures of the random walks page, on JSXGraph: the figures of walk-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="walk-planes".

import { FIGURES } from './walk-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('walk-planes', FIGURES);
