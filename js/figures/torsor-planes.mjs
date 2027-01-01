// ABOUTME: The live figures of the page on group schemes, on JSXGraph: the figures of torsor-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="torsor-planes".

import { FIGURES } from './torsor-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('torsor-planes', FIGURES);
