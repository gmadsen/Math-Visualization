// ABOUTME: The live figures of the page on reinforcement learning, on JSXGraph: the figures of reward-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="reward-planes".

import { FIGURES } from './reward-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('reward-planes', FIGURES);
