// ABOUTME: The live figures of the page on operator algebras, on JSXGraph: the figures of operator-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="operator-planes".

import { FIGURES } from './operator-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('operator-planes', FIGURES);
