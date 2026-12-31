// ABOUTME: The live figures of the page on spectral theory, on JSXGraph: the figures of spectrum-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="spectrum-planes".

import { FIGURES } from './spectrum-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('spectrum-planes', FIGURES);
