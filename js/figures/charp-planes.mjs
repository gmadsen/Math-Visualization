// ABOUTME: The live figures of the page on geometry in positive characteristic, on JSXGraph: the figures of charp-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="charp-planes".

import { FIGURES } from './charp-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('charp-planes', FIGURES);
