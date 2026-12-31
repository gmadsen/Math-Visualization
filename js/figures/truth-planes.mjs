// ABOUTME: The live figures of the page on Heyting algebras and toposes, on JSXGraph: the figures of truth-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="truth-planes".

import { FIGURES } from './truth-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('truth-planes', FIGURES);
