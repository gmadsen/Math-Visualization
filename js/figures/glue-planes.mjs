// ABOUTME: The live figures of the page on infinity-topoi, on JSXGraph: the figures of glue-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="glue-planes".

import { FIGURES } from './glue-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('glue-planes', FIGURES);
