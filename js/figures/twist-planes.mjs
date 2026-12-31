// ABOUTME: The live figures of the page on mapping class groups, on JSXGraph: the figures of twist-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="twist-planes".

import { FIGURES } from './twist-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('twist-planes', FIGURES);
