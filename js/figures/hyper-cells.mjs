// ABOUTME: The live board of the page on special functions: the coefficients of a hypergeometric series, by click or
// ABOUTME: keyboard, with goals.
// @ts-check
//
// The page loads this module because a widget says
// data-figure="hyper-cells"; its markup comes from
// widgets/hyper-cells/index.mjs. The rule, the goals and the picture are in
// hyper-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './hyper-cells-scene.mjs';

mountCells('hyper-cells', scene);
