// ABOUTME: The live figures of the page on continued fractions, on JSXGraph: the figures of fraction-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="fraction-planes".

import { FIGURES } from './fraction-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('fraction-planes', FIGURES);
