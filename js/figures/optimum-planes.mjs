// ABOUTME: The live figures of the page on combinatorial optimization, on JSXGraph: the figures of optimum-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="optimum-planes".

import { FIGURES } from './optimum-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('optimum-planes', FIGURES);
