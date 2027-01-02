// ABOUTME: The live figures of the page on geometric invariant theory, on JSXGraph: the figures of stable-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="stable-planes".

import { FIGURES } from './stable-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('stable-planes', FIGURES);
