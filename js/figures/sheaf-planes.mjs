// ABOUTME: The live figures of the sheaves page, on JSXGraph: the figures of sheaf-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="sheaf-planes".

import { FIGURES } from './sheaf-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('sheaf-planes', FIGURES);
