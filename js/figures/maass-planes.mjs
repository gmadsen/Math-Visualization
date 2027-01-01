// ABOUTME: The live figures of the page on Maass forms, on JSXGraph: the figures of maass-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="maass-planes".

import { FIGURES } from './maass-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('maass-planes', FIGURES);
