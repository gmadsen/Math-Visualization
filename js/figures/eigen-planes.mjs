// ABOUTME: The live figures of the random matrix theory page, on JSXGraph: the figures of eigen-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="eigen-planes".

import { FIGURES } from './eigen-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('eigen-planes', FIGURES);
