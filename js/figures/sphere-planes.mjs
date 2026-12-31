// ABOUTME: The live figures of the page on homotopy theory, on JSXGraph: the figures of sphere-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="sphere-planes".

import { FIGURES } from './sphere-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('sphere-planes', FIGURES);
