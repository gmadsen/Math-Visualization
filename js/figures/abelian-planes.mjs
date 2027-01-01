// ABOUTME: The live figures of the page on abelian varieties, on JSXGraph: the figures of abelian-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="abelian-planes".

import { FIGURES } from './abelian-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('abelian-planes', FIGURES);
