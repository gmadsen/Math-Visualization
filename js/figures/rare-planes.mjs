// ABOUTME: The live figures of the large deviations page, on JSXGraph: the figures of rare-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="rare-planes".

import { FIGURES } from './rare-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('rare-planes', FIGURES);
