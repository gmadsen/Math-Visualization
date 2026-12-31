// ABOUTME: The live figures of the page on statistical mechanics, on JSXGraph: the figures of ensemble-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="ensemble-planes".

import { FIGURES } from './ensemble-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('ensemble-planes', FIGURES);
