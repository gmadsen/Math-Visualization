// ABOUTME: The live figures of the page on quaternions and octonions, on JSXGraph: the figures of division-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="division-planes".

import { FIGURES } from './division-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('division-planes', FIGURES);
