// ABOUTME: The live figures of the deep learning theory page, on JSXGraph: the figures of net-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="net-planes".

import { FIGURES } from './net-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('net-planes', FIGURES);
