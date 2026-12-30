// ABOUTME: The live figures of the schemes page, on JSXGraph: the figures of scheme-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="scheme-planes".

import { FIGURES } from './scheme-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('scheme-planes', FIGURES);
