// ABOUTME: The live figures of the page on Ramsey theory, on JSXGraph: the figures of ramsey-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="ramsey-planes".

import { FIGURES } from './ramsey-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('ramsey-planes', FIGURES);
