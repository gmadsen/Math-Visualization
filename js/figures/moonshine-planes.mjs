// ABOUTME: The live figures of the page on moonshine, on JSXGraph: the figures of moonshine-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="moonshine-planes".

import { FIGURES } from './moonshine-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('moonshine-planes', FIGURES);
