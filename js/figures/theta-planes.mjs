// ABOUTME: The live figures of the page on theta functions, on JSXGraph: the figures of theta-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="theta-planes".

import { FIGURES } from './theta-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('theta-planes', FIGURES);
