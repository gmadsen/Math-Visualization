// ABOUTME: The live figures of the page on the Dirac equation, on JSXGraph: the figures of spinor-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="spinor-planes".

import { FIGURES } from './spinor-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('spinor-planes', FIGURES);
