// ABOUTME: The live figures of the page on model categories, on JSXGraph: the figures of fill-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="fill-planes".

import { FIGURES } from './fill-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('fill-planes', FIGURES);
