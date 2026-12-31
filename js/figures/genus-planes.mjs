// ABOUTME: The live figures of the page on quadratic forms, on JSXGraph: the figures of genus-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="genus-planes".

import { FIGURES } from './genus-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('genus-planes', FIGURES);
