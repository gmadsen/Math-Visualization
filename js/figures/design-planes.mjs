// ABOUTME: The live figures of the page on designs, on JSXGraph: the figures of design-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="design-planes".

import { FIGURES } from './design-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('design-planes', FIGURES);
