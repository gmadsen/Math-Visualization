// ABOUTME: The live figures of the page on advanced complex analysis, on JSXGraph: the figures of growth-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="growth-planes".

import { FIGURES } from './growth-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('growth-planes', FIGURES);
