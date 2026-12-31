// ABOUTME: The live figures of the page on symplectic manifolds, on JSXGraph: the figures of symplectic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="symplectic-planes".

import { FIGURES } from './symplectic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('symplectic-planes', FIGURES);
