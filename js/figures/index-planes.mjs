// ABOUTME: The live figures of the page on the index theorem, on JSXGraph: the figures of index-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="index-planes".

import { FIGURES } from './index-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('index-planes', FIGURES);
