// ABOUTME: The live board of the page on linear models: a plan for four weighings of three objects and the errors it leaves, by click
// ABOUTME: or keyboard, with goals.
// @ts-check
//
// The page loads this module because a widget says
// data-figure="weigh-cells"; its markup comes from
// widgets/weigh-cells/index.mjs. The rule, the goals and the picture are in
// weigh-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './weigh-cells-scene.mjs';

mountCells('weigh-cells', scene);
