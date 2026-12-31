// ABOUTME: The live figures of the matroid page, on JSXGraph: the figures of matroid-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="matroid-planes".

import { FIGURES } from './matroid-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('matroid-planes', FIGURES);
