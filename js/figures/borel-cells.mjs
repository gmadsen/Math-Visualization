// ABOUTME: The live boards of the descriptive set theory page: a set built from two operations, isolated points taken away,
// ABOUTME: and a game of three moves, by click or keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="borel-cells"; its markup comes from
// widgets/borel-cells/index.mjs. The sets, the goals and the picture are in
// borel-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './borel-cells-scene.mjs';

mountCells('borel-cells', scene, { fresh: ['code', 'derive', 'game'] });
