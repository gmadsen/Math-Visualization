// ABOUTME: The live figures of the page on Markov decision processes, on JSXGraph: the figures of decision-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="decision-planes".

import { FIGURES } from './decision-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('decision-planes', FIGURES);
