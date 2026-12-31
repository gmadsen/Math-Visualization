// ABOUTME: The live figures of the page on graph theory, on JSXGraph: the figures of network-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="network-planes".

import { FIGURES } from './network-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('network-planes', FIGURES);
