// ABOUTME: The live figures of the information geometry page, on JSXGraph: the figures of fisher-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="fisher-planes".

import { FIGURES } from './fisher-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('fisher-planes', FIGURES);
