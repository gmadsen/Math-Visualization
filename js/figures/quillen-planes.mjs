// ABOUTME: The live figures of the page on algebraic K-theory, on JSXGraph: the figures of quillen-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="quillen-planes".

import { FIGURES } from './quillen-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('quillen-planes', FIGURES);
