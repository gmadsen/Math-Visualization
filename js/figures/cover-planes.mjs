// ABOUTME: The live figures of the page on forms of half-integral weight, on JSXGraph: the figures of cover-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cover-planes".

import { FIGURES } from './cover-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cover-planes', FIGURES);
