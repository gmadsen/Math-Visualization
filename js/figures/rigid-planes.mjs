// ABOUTME: The live figures of the page on Mostow rigidity, on JSXGraph: the figures of rigid-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="rigid-planes".

import { FIGURES } from './rigid-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('rigid-planes', FIGURES);
