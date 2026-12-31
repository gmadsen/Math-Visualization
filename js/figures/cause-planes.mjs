// ABOUTME: The live figures of the causal inference page, on JSXGraph: the figures of cause-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cause-planes".

import { FIGURES } from './cause-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cause-planes', FIGURES);
