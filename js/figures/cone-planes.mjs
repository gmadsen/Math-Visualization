// ABOUTME: The live figures of the page on toric varieties, on JSXGraph: the figures of cone-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cone-planes".

import { FIGURES } from './cone-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cone-planes', FIGURES);
