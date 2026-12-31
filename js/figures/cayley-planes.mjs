// ABOUTME: The live figures of the page on geometric group theory, on JSXGraph: the figures of cayley-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cayley-planes".

import { FIGURES } from './cayley-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cayley-planes', FIGURES);
