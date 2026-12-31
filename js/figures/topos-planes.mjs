// ABOUTME: The live figures of the page on elementary topos theory, on JSXGraph: the figures of topos-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="topos-planes".

import { FIGURES } from './topos-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('topos-planes', FIGURES);
