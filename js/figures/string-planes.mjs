// ABOUTME: The live figures of the page on string theory, on JSXGraph: the figures of string-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="string-planes".

import { FIGURES } from './string-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('string-planes', FIGURES);
