// ABOUTME: The live figures of the page on singular cubics, on JSXGraph: the figures of node-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="node-planes".

import { FIGURES } from './node-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('node-planes', FIGURES);
