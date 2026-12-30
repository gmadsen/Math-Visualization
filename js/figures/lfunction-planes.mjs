// ABOUTME: The live figures of the L-functions page, on JSXGraph: the figures of lfunction-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="lfunction-planes".

import { FIGURES } from './lfunction-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('lfunction-planes', FIGURES);
