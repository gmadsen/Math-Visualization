// ABOUTME: The live figures of the page on group cohomology, on JSXGraph: the figures of cocycle-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cocycle-planes".

import { FIGURES } from './cocycle-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cocycle-planes', FIGURES);
