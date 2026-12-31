// ABOUTME: The live figures of the page on special relativity, on JSXGraph: the figures of spacetime-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="spacetime-planes".

import { FIGURES } from './spacetime-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('spacetime-planes', FIGURES);
