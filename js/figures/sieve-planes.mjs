// ABOUTME: The live figures of the page on analytic number theory, on JSXGraph: the figures of sieve-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="sieve-planes".

import { FIGURES } from './sieve-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('sieve-planes', FIGURES);
