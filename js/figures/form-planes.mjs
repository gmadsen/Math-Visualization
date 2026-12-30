// ABOUTME: The live figures of the differential forms page, on JSXGraph: the figures of form-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="form-planes".

import { FIGURES } from './form-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('form-planes', FIGURES);
