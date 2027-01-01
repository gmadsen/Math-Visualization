// ABOUTME: The live figures of the page on cobordism, on JSXGraph: the figures of bordism-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="bordism-planes".

import { FIGURES } from './bordism-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('bordism-planes', FIGURES);
