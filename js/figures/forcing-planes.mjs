// ABOUTME: The live figures of the page on forcing, on JSXGraph: the figures of forcing-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="forcing-planes".

import { FIGURES } from './forcing-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('forcing-planes', FIGURES);
