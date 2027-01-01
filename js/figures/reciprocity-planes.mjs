// ABOUTME: The live figures of the page on the Langlands program, on JSXGraph: the figures of reciprocity-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="reciprocity-planes".

import { FIGURES } from './reciprocity-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('reciprocity-planes', FIGURES);
