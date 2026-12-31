// ABOUTME: The live figures of the page on Frobenius and reciprocity, on JSXGraph: the figures of frobenius-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="frobenius-planes".

import { FIGURES } from './frobenius-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('frobenius-planes', FIGURES);
