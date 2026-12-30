// ABOUTME: The live figures of the partial differential equations page, on JSXGraph: the figures of pde-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="pde-planes".

import { FIGURES } from './pde-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('pde-planes', FIGURES);
