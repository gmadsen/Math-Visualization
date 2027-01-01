// ABOUTME: The live figures of the page on the Ricci flow, on JSXGraph: the figures of shrink-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="shrink-planes".

import { FIGURES } from './shrink-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('shrink-planes', FIGURES);
