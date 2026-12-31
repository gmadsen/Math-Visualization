// ABOUTME: The live figures of the page on model theory, on JSXGraph: the figures of model-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="model-planes".

import { FIGURES } from './model-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('model-planes', FIGURES);
