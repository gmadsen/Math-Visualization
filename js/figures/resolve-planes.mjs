// ABOUTME: The live figures of the page on Khovanov homology, on JSXGraph: the figures of resolve-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="resolve-planes".

import { FIGURES } from './resolve-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('resolve-planes', FIGURES);
