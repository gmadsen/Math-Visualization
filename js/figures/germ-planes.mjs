// ABOUTME: The live figures of the page on analytic continuation, on JSXGraph: the figures of germ-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="germ-planes".

import { FIGURES } from './germ-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('germ-planes', FIGURES);
