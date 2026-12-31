// ABOUTME: The live figures of the page on order theory, on JSXGraph: the figures of order-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="order-planes".

import { FIGURES } from './order-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('order-planes', FIGURES);
