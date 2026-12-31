// ABOUTME: The live figures of the page on classical mechanics, on JSXGraph: the figures of mechanics-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="mechanics-planes".

import { FIGURES } from './mechanics-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('mechanics-planes', FIGURES);
