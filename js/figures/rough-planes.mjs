// ABOUTME: The live figures of the page on geometric measure theory, on JSXGraph: the figures of rough-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="rough-planes".

import { FIGURES } from './rough-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('rough-planes', FIGURES);
