// ABOUTME: The live figures of the stochastic processes page, on JSXGraph: the figures of martingale-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="martingale-planes".

import { FIGURES } from './martingale-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('martingale-planes', FIGURES);
