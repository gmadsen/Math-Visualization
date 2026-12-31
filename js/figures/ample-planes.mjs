// ABOUTME: The live figures of the page on positivity and ample line bundles, on JSXGraph: the figures of ample-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="ample-planes".

import { FIGURES } from './ample-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('ample-planes', FIGURES);
