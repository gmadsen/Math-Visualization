// ABOUTME: The live figures of the page on numerical analysis, on JSXGraph: the figures of accuracy-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="accuracy-planes".

import { FIGURES } from './accuracy-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('accuracy-planes', FIGURES);
