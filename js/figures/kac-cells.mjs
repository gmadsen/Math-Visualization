// ABOUTME: The live boards of the conformal field theory page: the weights of the minimal models and the products of their
// ABOUTME: fields, pressed by click or keyboard, with goals; a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="kac-cells"; its markup comes from
// widgets/kac-cells/index.mjs. The mathematics, the goals and the picture are
// in kac-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './kac-cells-scene.mjs';

mountCells('kac-cells', scene);
