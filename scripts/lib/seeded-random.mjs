// ABOUTME: Init script that makes Math.random deterministic in a browser page under test.
// ABOUTME: Shared by the browser tests so widgets that randomise at load look the same on every run.

// One fixed seed for every browser test: a failure seen in CI then reproduces
// locally, and a gate never passes or fails on a lucky draw.
export const RANDOM_SEED = 0x9e3779b9;

// Runs before any page script (pass to context.addInitScript with a seed):
// replaces Math.random with mulberry32.
export function seedRandomInitScript(seed) {
  let a = seed >>> 0;
  Math.random = function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
