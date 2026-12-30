// ABOUTME: The live boards of the proof theory page: sequents taken apart, lemmas copied and a hydra cut, by click or
// ABOUTME: keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="proof-cells"; its markup comes from
// widgets/proof-cells/index.mjs. The rules, the goals and the picture are in
// proof-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './proof-cells-scene.mjs';

mountCells('proof-cells', scene, { fresh: ['prove', 'copies', 'hydra'] });
