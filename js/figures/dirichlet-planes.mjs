// ABOUTME: The live figures of the Dirichlet series page, on JSXGraph: the figures of dirichlet-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="dirichlet-planes".

import { FIGURES } from './dirichlet-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('dirichlet-planes', FIGURES);
