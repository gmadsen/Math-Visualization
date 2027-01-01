// ABOUTME: The live figures of the page on quantum groups, on JSXGraph: the figures of strand-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="strand-planes".

import { FIGURES } from './strand-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('strand-planes', FIGURES);
