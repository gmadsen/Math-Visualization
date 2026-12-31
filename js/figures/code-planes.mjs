// ABOUTME: The live figures of the page on coding theory, on JSXGraph: the figures of code-planes-scene.mjs.
// @ts-check
//
// The page loads this module because a widget says data-figure="code-planes".

import { FIGURES } from './code-planes-scene.mjs';
import { mountPlanes } from './plane.mjs';

mountPlanes('code-planes', FIGURES);
