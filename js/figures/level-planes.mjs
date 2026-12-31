// ABOUTME: The live figures of the page on modular curves, on JSXGraph: the figures of level-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="level-planes".

import { FIGURES } from './level-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('level-planes', FIGURES);
