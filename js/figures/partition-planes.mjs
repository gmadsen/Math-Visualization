// ABOUTME: The live figures of the page on partitions, on JSXGraph: the figures of partition-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="partition-planes".

import { FIGURES } from './partition-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('partition-planes', FIGURES);
