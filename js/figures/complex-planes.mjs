// ABOUTME: The live planes of the complex analysis page, on JSXGraph: the figures of complex-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="complex-planes".

import { FIGURES } from './complex-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('complex-planes', FIGURES);
