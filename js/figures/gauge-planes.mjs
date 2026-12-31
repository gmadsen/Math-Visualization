// ABOUTME: The live figures of the page on gauge theory, on JSXGraph: the figures of gauge-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="gauge-planes".

import { FIGURES } from './gauge-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('gauge-planes', FIGURES);
