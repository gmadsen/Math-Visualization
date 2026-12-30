// ABOUTME: The live figures on a plane of the functional analysis page, on JSXGraph: the figures of functional-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="functional-planes".

import { FIGURES } from './functional-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('functional-planes', FIGURES);
