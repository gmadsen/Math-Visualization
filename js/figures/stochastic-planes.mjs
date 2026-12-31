// ABOUTME: The live figures of the stochastic calculus page, on JSXGraph: the figures of stochastic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="stochastic-planes".

import { FIGURES } from './stochastic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('stochastic-planes', FIGURES);
