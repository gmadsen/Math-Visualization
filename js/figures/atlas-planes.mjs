// ABOUTME: The live figures of the page on algebraic spaces, on JSXGraph: the figures of atlas-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="atlas-planes".

import { FIGURES } from './atlas-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('atlas-planes', FIGURES);
