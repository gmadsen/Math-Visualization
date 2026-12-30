// ABOUTME: The live figures of the smooth manifolds page, on JSXGraph: the figures of manifold-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="manifold-planes".

import { FIGURES } from './manifold-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('manifold-planes', FIGURES);
