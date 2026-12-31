// ABOUTME: The live figures of the page on game theory, on JSXGraph: the figures of payoff-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="payoff-planes".

import { FIGURES } from './payoff-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('payoff-planes', FIGURES);
