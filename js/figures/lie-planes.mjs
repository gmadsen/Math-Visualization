// ABOUTME: The live figures of the Lie groups page, on JSXGraph: the figures of lie-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="lie-planes".

import { FIGURES } from './lie-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('lie-planes', FIGURES);
