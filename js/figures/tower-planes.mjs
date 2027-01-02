// ABOUTME: The live figures of the page on Iwasawa theory, on JSXGraph: the figures of tower-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="tower-planes".

import { FIGURES } from './tower-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('tower-planes', FIGURES);
