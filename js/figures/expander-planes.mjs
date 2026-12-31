// ABOUTME: The live figures of the expanders page, on JSXGraph: the figures of expander-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="expander-planes".

import { FIGURES } from './expander-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('expander-planes', FIGURES);
