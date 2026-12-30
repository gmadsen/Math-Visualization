// ABOUTME: The live figures of the algebraic number theory page, on JSXGraph: the figures of integer-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="integer-planes".

import { FIGURES } from './integer-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('integer-planes', FIGURES);
