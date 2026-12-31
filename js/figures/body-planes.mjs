// ABOUTME: The live figures of the page on convex geometry, on JSXGraph: the figures of body-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="body-planes".

import { FIGURES } from './body-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('body-planes', FIGURES);
