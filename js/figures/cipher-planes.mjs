// ABOUTME: The live figures of the page on mathematics and cryptography, on JSXGraph: the figures of cipher-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="cipher-planes".

import { FIGURES } from './cipher-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('cipher-planes', FIGURES);
