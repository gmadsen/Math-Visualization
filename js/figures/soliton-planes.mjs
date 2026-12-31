// ABOUTME: The live figures of the page on integrable systems, on JSXGraph: the figures of soliton-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="soliton-planes".

import { FIGURES } from './soliton-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('soliton-planes', FIGURES);
