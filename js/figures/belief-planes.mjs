// ABOUTME: The live figures of the page on POMDPs, on JSXGraph: the figures of belief-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="belief-planes".

import { FIGURES } from './belief-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('belief-planes', FIGURES);
