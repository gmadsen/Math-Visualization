// ABOUTME: The live figures of the page on motives, on JSXGraph: the figures of motive-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="motive-planes".

import { FIGURES } from './motive-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('motive-planes', FIGURES);
