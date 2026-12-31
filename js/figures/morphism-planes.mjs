// ABOUTME: The live figures of the page on morphisms and fiber products, on JSXGraph: the figures of morphism-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="morphism-planes".

import { FIGURES } from './morphism-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('morphism-planes', FIGURES);
