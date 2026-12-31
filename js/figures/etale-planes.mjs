// ABOUTME: The live figures of the étale cohomology page, on JSXGraph: the figures of etale-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="etale-planes".

import { FIGURES } from './etale-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('etale-planes', FIGURES);
