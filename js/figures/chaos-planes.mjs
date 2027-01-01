// ABOUTME: The live figures of the page on mathematical chaos, on JSXGraph: the figures of chaos-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="chaos-planes".

import { FIGURES } from './chaos-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('chaos-planes', FIGURES);
