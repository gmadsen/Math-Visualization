// ABOUTME: The live figures of the commutative algebra page, on JSXGraph: the figures of ring-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="ring-planes".

import { FIGURES } from './ring-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('ring-planes', FIGURES);
