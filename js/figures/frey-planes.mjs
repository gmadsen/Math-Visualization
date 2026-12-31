// ABOUTME: The live figures of the page on modularity and Fermat's last theorem, on JSXGraph: the figures of frey-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="frey-planes".

import { FIGURES } from './frey-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('frey-planes', FIGURES);
