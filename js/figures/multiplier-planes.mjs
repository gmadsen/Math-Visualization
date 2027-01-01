// ABOUTME: The live figures of the page on complex multiplication, on JSXGraph: the figures of multiplier-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="multiplier-planes".

import { FIGURES } from './multiplier-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('multiplier-planes', FIGURES);
