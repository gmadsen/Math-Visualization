// ABOUTME: The live figures of the page on general relativity, on JSXGraph: the figures of falling-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="falling-planes".

import { FIGURES } from './falling-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('falling-planes', FIGURES);
