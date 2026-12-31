// ABOUTME: The live figures of the projective plane page, on JSXGraph: the figures of projective-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="projective-planes".

import { FIGURES } from './projective-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('projective-planes', FIGURES);
