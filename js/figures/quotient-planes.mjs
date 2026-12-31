// ABOUTME: The live figures of the page on stacks, on JSXGraph: the figures of quotient-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="quotient-planes".

import { FIGURES } from './quotient-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('quotient-planes', FIGURES);
