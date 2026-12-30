// ABOUTME: The live figures of the sheaf cohomology page, on JSXGraph: the figures of cohomology-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cohomology-planes".

import { FIGURES } from './cohomology-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cohomology-planes', FIGURES);
