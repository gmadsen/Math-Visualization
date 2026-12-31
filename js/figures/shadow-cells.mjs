// ABOUTME: The live board of the page on integral transforms: a picture of nine cells and its sums along lines, by click or
// ABOUTME: keyboard, with goals.
// @ts-check
//
// The page loads this module because a widget says
// data-figure="shadow-cells"; its markup comes from
// widgets/shadow-cells/index.mjs. The rule, the goals and the picture are in
// shadow-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './shadow-cells-scene.mjs';

mountCells('shadow-cells', scene);
