// ABOUTME: The live figures of the page on variational methods, on JSXGraph: the figures of path-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="path-planes".

import { FIGURES } from './path-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('path-planes', FIGURES);
