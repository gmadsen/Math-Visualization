// ABOUTME: The live figures of the page on arithmetic statistics, on JSXGraph: the figures of census-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="census-planes".

import { FIGURES } from './census-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('census-planes', FIGURES);
