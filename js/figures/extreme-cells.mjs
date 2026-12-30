// ABOUTME: The live boards of the extreme value theory page: records in an order the reader changes, and days of high
// ABOUTME: water that come in clusters, by click or keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="extreme-cells"; its markup comes from
// widgets/extreme-cells/index.mjs. The records, the goals and the picture are in
// extreme-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './extreme-cells-scene.mjs';

mountCells('extreme-cells', scene, { fresh: ['records', 'clusters'] });
