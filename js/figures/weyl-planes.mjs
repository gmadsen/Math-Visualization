// ABOUTME: The live figures of the page on D-modules, on JSXGraph: the figures of weyl-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="weyl-planes".

import { FIGURES } from './weyl-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('weyl-planes', FIGURES);
