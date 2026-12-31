// ABOUTME: The live figures of the page on quantum field theory, on JSXGraph: the figures of vacuum-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="vacuum-planes".

import { FIGURES } from './vacuum-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('vacuum-planes', FIGURES);
