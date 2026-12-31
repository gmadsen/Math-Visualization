// ABOUTME: The live figures of the page on additive number theory, on JSXGraph: the figures of additive-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="additive-planes".

import { FIGURES } from './additive-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('additive-planes', FIGURES);
