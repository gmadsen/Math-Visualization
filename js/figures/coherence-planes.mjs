// ABOUTME: The live figures of the page on ∞-categories, on JSXGraph: the figures of coherence-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="coherence-planes".

import { FIGURES } from './coherence-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('coherence-planes', FIGURES);
