// ABOUTME: The live boards of the page on perfectoid spaces: sums with and without carrying and repeated p-th powers, by click or
// ABOUTME: keyboard, with goals; a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="digit-cells"; its markup comes from
// widgets/digit-cells/index.mjs. The rule, the goals and the picture are in
// digit-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './digit-cells-scene.mjs';

mountCells('digit-cells', scene);
