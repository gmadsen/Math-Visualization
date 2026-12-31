// ABOUTME: The live figures of the high-dimensional geometry page, on JSXGraph: the figures of highdim-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="highdim-planes".

import { FIGURES } from './highdim-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('highdim-planes', FIGURES);
