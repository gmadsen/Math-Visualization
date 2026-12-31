// ABOUTME: The live figures of the graphical models page, on JSXGraph: the figures of graph-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="graph-planes".

import { FIGURES } from './graph-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('graph-planes', FIGURES);
