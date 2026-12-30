// ABOUTME: The live boards of the transcendence page: a polynomial built coefficient by coefficient, and nine numbers
// ABOUTME: sorted, by click or keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="transcendence-cells"; its markup comes from
// widgets/transcendence-cells/index.mjs. The numbers, the goals and the picture are in
// transcendence-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './transcendence-cells-scene.mjs';

mountCells('transcendence-cells', scene, { fresh: ['poly', 'sort'] });
