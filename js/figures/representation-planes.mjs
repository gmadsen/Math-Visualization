// ABOUTME: The live figures of the representation theory page, on JSXGraph: the figures of representation-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="representation-planes".

import { FIGURES } from './representation-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('representation-planes', FIGURES);
