// ABOUTME: The live figures of the page on ZFC and ordinals, on JSXGraph: the figures of zfc-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="zfc-planes".

import { FIGURES } from './zfc-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('zfc-planes', FIGURES);
