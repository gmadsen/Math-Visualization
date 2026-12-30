// ABOUTME: The live figures of the real analysis page, on JSXGraph: the figures of analysis-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="analysis-planes".

import { FIGURES } from './analysis-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('analysis-planes', FIGURES);
