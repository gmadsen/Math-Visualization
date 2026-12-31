// ABOUTME: The live figures of the page on type theory, on JSXGraph: the figures of type-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="type-planes".

import { FIGURES } from './type-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('type-planes', FIGURES);
