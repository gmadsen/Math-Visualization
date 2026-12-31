// ABOUTME: The live boards of the page on permutation groups: a tile puzzle, blocks of a hexagon, symmetries of the Fano plane and
// ABOUTME: a tree of swaps, by click or keyboard, with goals.
// @ts-check
//
// The page loads this module because a widget says
// data-figure="group-cells"; its markup comes from
// widgets/group-cells/index.mjs. The rule, the goals and the picture are in
// group-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './group-cells-scene.mjs';

mountCells('group-cells', scene);
