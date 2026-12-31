// ABOUTME: The live figures of the statistical learning theory page, on JSXGraph: the figures of learning-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="learning-planes".

import { FIGURES } from './learning-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('learning-planes', FIGURES);
