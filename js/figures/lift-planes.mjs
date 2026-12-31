// ABOUTME: The live figures of the page on deformation theory, on JSXGraph: the figures of lift-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="lift-planes".

import { FIGURES } from './lift-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('lift-planes', FIGURES);
