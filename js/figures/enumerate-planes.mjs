// ABOUTME: The live figures of the page on Donaldson–Thomas and Gromov–Witten invariants, on JSXGraph: the figures of enumerate-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="enumerate-planes".

import { FIGURES } from './enumerate-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('enumerate-planes', FIGURES);
