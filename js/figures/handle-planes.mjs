// ABOUTME: The live figures of the page on surgery theory, on JSXGraph: the figures of handle-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="handle-planes".

import { FIGURES } from './handle-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('handle-planes', FIGURES);
