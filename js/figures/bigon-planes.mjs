// ABOUTME: The live figures of the page on Heegaard Floer homology, on JSXGraph: the figures of bigon-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="bigon-planes".

import { FIGURES } from './bigon-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('bigon-planes', FIGURES);
