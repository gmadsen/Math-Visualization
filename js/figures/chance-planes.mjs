// ABOUTME: The live figures of the page on the probabilistic method, on JSXGraph: the figures of chance-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="chance-planes".

import { FIGURES } from './chance-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('chance-planes', FIGURES);
