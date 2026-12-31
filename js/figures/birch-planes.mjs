// ABOUTME: The live figures of the page on the conjecture of Birch and Swinnerton-Dyer, on JSXGraph: the figures of birch-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="birch-planes".

import { FIGURES } from './birch-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('birch-planes', FIGURES);
