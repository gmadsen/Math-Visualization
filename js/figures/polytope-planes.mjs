// ABOUTME: The live figures of the page on polytopes and Ehrhart theory, on JSXGraph: the figures of polytope-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="polytope-planes".

import { FIGURES } from './polytope-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('polytope-planes', FIGURES);
