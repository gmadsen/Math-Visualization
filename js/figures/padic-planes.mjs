// ABOUTME: The live figures of the p-adic numbers page, on JSXGraph: the figures of padic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="padic-planes".

import { FIGURES } from './padic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('padic-planes', FIGURES);
