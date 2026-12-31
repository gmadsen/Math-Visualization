// ABOUTME: The live figures of the page on class field theory, on JSXGraph: the figures of classfield-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="classfield-planes".

import { FIGURES } from './classfield-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('classfield-planes', FIGURES);
