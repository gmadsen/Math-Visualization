// ABOUTME: The live boards of the combinatorial games page: allowed moves, Nim against the computer, the value of a position,
// ABOUTME: dominoes for two players and stalks, by click or keyboard, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="game-cells"; its markup comes from
// widgets/game-cells/index.mjs. The games, the goals and the picture are in
// game-cells-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './game-cells-scene.mjs';

mountCells('game-cells', scene, { fresh: ['marks', 'nim', 'mex', 'domino', 'stalk'] });
