// ABOUTME: The live figures of the page on Kähler geometry, on JSXGraph: the figures of hermitian-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="hermitian-planes".

import { FIGURES } from './hermitian-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('hermitian-planes', FIGURES);
