// ABOUTME: The live figures of the page on Shimura varieties, on JSXGraph: the figures of datum-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="datum-planes".

import { FIGURES } from './datum-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('datum-planes', FIGURES);
