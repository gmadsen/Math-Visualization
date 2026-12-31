// ABOUTME: The live figures of the kernel methods page, on JSXGraph: the figures of kernel-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="kernel-planes".

import { FIGURES } from './kernel-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('kernel-planes', FIGURES);
