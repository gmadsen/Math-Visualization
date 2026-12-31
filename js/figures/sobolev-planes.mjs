// ABOUTME: The live figures of the page on distributions and Sobolev spaces, on JSXGraph: the figures of sobolev-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="sobolev-planes".

import { FIGURES } from './sobolev-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('sobolev-planes', FIGURES);
