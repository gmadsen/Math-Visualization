// ABOUTME: The live figures of the first-order logic page, on JSXGraph: the figures of logic-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="logic-planes".

import { FIGURES } from './logic-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('logic-planes', FIGURES);
