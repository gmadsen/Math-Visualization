// ABOUTME: The live figures of the page on computability, on JSXGraph: the figures of machine-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="machine-planes".

import { FIGURES } from './machine-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('machine-planes', FIGURES);
