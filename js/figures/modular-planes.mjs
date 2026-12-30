// ABOUTME: The live figures of the modular forms page, on JSXGraph: the figures of modular-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="modular-planes".

import { FIGURES } from './modular-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('modular-planes', FIGURES);
