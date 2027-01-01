// ABOUTME: The live figures of the page on several complex variables, on JSXGraph: the figures of domain-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="domain-planes".

import { FIGURES } from './domain-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('domain-planes', FIGURES);
