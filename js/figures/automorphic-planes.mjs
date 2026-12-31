// ABOUTME: The live figures of the page on automorphic forms, on JSXGraph: the figures of automorphic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="automorphic-planes".

import { FIGURES } from './automorphic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('automorphic-planes', FIGURES);
