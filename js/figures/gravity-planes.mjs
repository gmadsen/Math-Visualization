// ABOUTME: The live figures of the page on the three-body problem, on JSXGraph: the figures of gravity-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="gravity-planes".

import { FIGURES } from './gravity-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('gravity-planes', FIGURES);
