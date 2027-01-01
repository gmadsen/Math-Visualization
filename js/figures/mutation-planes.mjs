// ABOUTME: The live figures of the page on cluster algebras, on JSXGraph: the figures of mutation-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="mutation-planes".

import { FIGURES } from './mutation-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('mutation-planes', FIGURES);
