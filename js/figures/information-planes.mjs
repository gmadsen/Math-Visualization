// ABOUTME: The live figures of the information theory page, on JSXGraph: the figures of information-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="information-planes".

import { FIGURES } from './information-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('information-planes', FIGURES);
