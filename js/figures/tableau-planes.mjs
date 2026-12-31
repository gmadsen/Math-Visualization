// ABOUTME: The live figures of the page on algebraic combinatorics, on JSXGraph: the figures of tableau-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="tableau-planes".

import { FIGURES } from './tableau-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('tableau-planes', FIGURES);
