// ABOUTME: The live figures of the topological data analysis page, on JSXGraph: the figures of shape-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="shape-planes".

import { FIGURES } from './shape-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('shape-planes', FIGURES);
