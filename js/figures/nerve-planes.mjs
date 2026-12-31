// ABOUTME: The live figures of the page on simplicial sets, on JSXGraph: the figures of nerve-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="nerve-planes".

import { FIGURES } from './nerve-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('nerve-planes', FIGURES);
