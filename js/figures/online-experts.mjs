// ABOUTME: The live boards of the online learning page: errors, outcomes and arms chosen by click or keyboard, one
// ABOUTME: slider, with goals; one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="online-experts"; its markup comes from
// widgets/online-experts/index.mjs. The learner's rules and the picture are in
// online-experts-scene.mjs, and how a board of cells is pressed in cells.mjs.

import { mountCells } from './cells.mjs';
import * as scene from './online-experts-scene.mjs';

// A goal about arms starts from the same counts each time: its check is about the pulls made for it.
mountCells('online-experts', scene, { sliders: { hedge: { key: 'eta', digits: 1 } }, fresh: ['arms'] });
