// ABOUTME: The live figures of the mathematical statistics page, on JSXGraph: the figures of statistics-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="statistics-planes".

import { FIGURES } from './statistics-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('statistics-planes', FIGURES);
