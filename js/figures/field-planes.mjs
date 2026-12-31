// ABOUTME: The live figures of the page on the equation of Klein and Gordon, on JSXGraph: the figures of field-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="field-planes".

import { FIGURES } from './field-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('field-planes', FIGURES);
