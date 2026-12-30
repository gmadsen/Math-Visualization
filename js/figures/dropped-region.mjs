// ABOUTME: The live board of counterexamples.html on which the reader chooses a region of squares, by click or keyboard,
// ABOUTME: with goals about antiderivatives.
// @ts-check
//
// The markup is in counterexamples.html, a hand-written page. The mathematics
// and the picture are in dropped-region-scene.mjs, and how a board of cells is
// pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './dropped-region-scene.mjs';

mountCells('dropped-region', scene, { fresh: ['region'] });
