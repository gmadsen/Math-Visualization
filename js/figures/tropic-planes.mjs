// ABOUTME: The live figures of the page on tropical geometry, on JSXGraph: the figures of tropic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="tropic-planes".

import { FIGURES } from './tropic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('tropic-planes', FIGURES);
