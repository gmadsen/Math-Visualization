// ABOUTME: The live figures of the page on cocartesian fibrations, on JSXGraph: the figures of family-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="family-planes".

import { FIGURES } from './family-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('family-planes', FIGURES);
