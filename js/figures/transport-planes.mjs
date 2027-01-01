// ABOUTME: The live figures of the page on optimal transport, on JSXGraph: the figures of transport-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="transport-planes".

import { FIGURES } from './transport-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('transport-planes', FIGURES);
