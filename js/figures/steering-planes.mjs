// ABOUTME: The live figures of the page on optimal control, on JSXGraph: the figures of steering-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="steering-planes".

import { FIGURES } from './steering-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('steering-planes', FIGURES);
