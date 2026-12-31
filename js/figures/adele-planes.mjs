// ABOUTME: The live figures of the page on adèles and idèles, on JSXGraph: the figures of adele-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="adele-planes".

import { FIGURES } from './adele-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('adele-planes', FIGURES);
