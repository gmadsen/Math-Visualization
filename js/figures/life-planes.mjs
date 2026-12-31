// ABOUTME: The live figures of the mathematical biology page, on JSXGraph: the figures of life-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="life-planes".

import { FIGURES } from './life-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('life-planes', FIGURES);
