// ABOUTME: The live boards of the queueing theory page: customers who come and wait at one server, and jobs in an order the
// ABOUTME: reader changes, by click or keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="queue-cells"; its markup comes from
// widgets/queue-cells/index.mjs. The queues, the goals and the picture are in
// queue-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './queue-cells-scene.mjs';

mountCells('queue-cells', scene, { fresh: ['slots', 'order'] });
