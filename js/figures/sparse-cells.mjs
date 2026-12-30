// ABOUTME: The live boards of the compressed sensing page: weighings, sizes and frequencies chosen by click or
// ABOUTME: keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="sparse-cells"; its markup comes from
// widgets/sparse-cells/index.mjs. What can be told apart, and the picture, are
// in sparse-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './sparse-cells-scene.mjs';

mountCells('sparse-cells', scene);
