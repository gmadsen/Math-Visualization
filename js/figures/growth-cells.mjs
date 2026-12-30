// ABOUTME: The live board of the stochastic PDE page: a surface that grows block by block, by click or keyboard, with goals.
// ABOUTME: Each goal starts from the first surface.
// @ts-check
//
// The page loads this module because a widget says
// data-figure="growth-cells"; its markup comes from
// widgets/growth-cells/index.mjs. The rule, the goals and the picture are in
// growth-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './growth-cells-scene.mjs';

mountCells('growth-cells', scene, { fresh: ['corner'] });
