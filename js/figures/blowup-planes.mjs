// ABOUTME: The live figures of the page on resolution of singularities, on JSXGraph: the figures of blowup-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="blowup-planes".

import { FIGURES } from './blowup-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('blowup-planes', FIGURES);
