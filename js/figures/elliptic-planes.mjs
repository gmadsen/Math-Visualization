// ABOUTME: The live figures of the elliptic curves page, on JSXGraph: the figures of elliptic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="elliptic-planes".

import { FIGURES } from './elliptic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('elliptic-planes', FIGURES);
