// ABOUTME: The live figures of the page on the Schrödinger equation, on JSXGraph: the figures of quantum-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="quantum-planes".

import { FIGURES } from './quantum-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('quantum-planes', FIGURES);
