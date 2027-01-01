// ABOUTME: The live figures of the page on birational geometry, on JSXGraph: the figures of mori-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="mori-planes".

import { FIGURES } from './mori-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('mori-planes', FIGURES);
