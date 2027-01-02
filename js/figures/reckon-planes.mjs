// ABOUTME: The live figures of the page on computational number theory, on JSXGraph: the figures of reckon-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="reckon-planes".

import { FIGURES } from './reckon-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('reckon-planes', FIGURES);
