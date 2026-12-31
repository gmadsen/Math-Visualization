// ABOUTME: The live figures of the page on Hodge theory, on JSXGraph: the figures of period-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="period-planes".

import { FIGURES } from './period-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('period-planes', FIGURES);
