// ABOUTME: The live figures of the page on the étale fundamental group, on JSXGraph: the figures of sheet-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="sheet-planes".

import { FIGURES } from './sheet-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('sheet-planes', FIGURES);
