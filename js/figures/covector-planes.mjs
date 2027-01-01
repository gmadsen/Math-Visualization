// ABOUTME: The live figures of the page on microlocal analysis, on JSXGraph: the figures of covector-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="covector-planes".

import { FIGURES } from './covector-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('covector-planes', FIGURES);
