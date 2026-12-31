// ABOUTME: The live figures of the complexity theory page, on JSXGraph: the figures of complexity-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="complexity-planes".

import { FIGURES } from './complexity-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('complexity-planes', FIGURES);
