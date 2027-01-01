// ABOUTME: The live figures of the page on condensed mathematics, on JSXGraph: the figures of condense-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="condense-planes".

import { FIGURES } from './condense-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('condense-planes', FIGURES);
