// ABOUTME: The live figures of the page on mathematical finance, on JSXGraph: the figures of finance-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="finance-planes".

import { FIGURES } from './finance-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('finance-planes', FIGURES);
