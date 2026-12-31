// ABOUTME: The live figures of the Riemannian geometry page, on JSXGraph: the figures of riemannian-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="riemannian-planes".

import { FIGURES } from './riemannian-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('riemannian-planes', FIGURES);
