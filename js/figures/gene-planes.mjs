// ABOUTME: The live figures of the computational molecular biology page, on JSXGraph: the figures of gene-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="gene-planes".

import { FIGURES } from './gene-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('gene-planes', FIGURES);
