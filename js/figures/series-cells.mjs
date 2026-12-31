// ABOUTME: The live board of the page on ordinary differential equations: the coefficients of a series solution, by click or
// ABOUTME: keyboard, with goals.
// @ts-check
//
// The page loads this module because a widget says
// data-figure="series-cells"; its markup comes from
// widgets/series-cells/index.mjs. The rule, the goals and the picture are in
// series-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './series-cells-scene.mjs';

mountCells('series-cells', scene);
