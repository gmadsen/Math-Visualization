// ABOUTME: The live figures of the page on vertex operator algebras, on JSXGraph: the figures of vertex-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="vertex-planes".

import { FIGURES } from './vertex-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('vertex-planes', FIGURES);
