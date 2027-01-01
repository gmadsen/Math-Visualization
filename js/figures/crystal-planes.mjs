// ABOUTME: The live figures of the page on crystalline cohomology, on JSXGraph: the figures of crystal-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="crystal-planes".

import { FIGURES } from './crystal-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('crystal-planes', FIGURES);
