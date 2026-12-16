#!/usr/bin/env node
// ABOUTME: Unit test for scripts/lib/theme-literals.mjs, the static gate against theme-insensitive colour literals
// ABOUTME: in CSS: what it flags (paint properties) and what it deliberately allows (token blocks, shadows, print, scrims).

import { themeLiterals } from './lib/theme-literals.mjs';

let failures = 0;
function check(name, css, expected) {
  const got = themeLiterals(css).map((h) => `${h.property}:${h.literal}`);
  const ok = JSON.stringify(got) === JSON.stringify(expected);
  if (!ok) {
    failures++;
    console.error(`FAIL ${name}\n  expected ${JSON.stringify(expected)}\n  got      ${JSON.stringify(got)}`);
  }
}

check('hex colour on a heading', 'h2{font-size:1rem;color:#fff}', ['color:#fff']);
check('rgba background and border shorthand',
  '.a{background:rgba(88,196,221,0.05);border:1px solid #2a3242}',
  ['background:rgba(88,196,221,0.05)', 'border:#2a3242']);
check('svg paint and named colours', '.n text{fill:white;stroke:#000}', ['fill:white', 'stroke:#000']);
check('tokens and color-mix are fine',
  'h2{color:var(--heading)} .c{background:color-mix(in srgb, var(--blue) 5%, transparent)}', []);
check(':root and theme blocks define tokens', ':root{--bg:#0f1218} html[data-theme="light"]{--bg:#fdfcfa}', []);
check('colour-scheme blocks define tokens', 'html[data-scheme="paper"][data-theme="light"]{--bg:#f3ead6}', []);
check('theme-scoped rule with a literal is still a token block',
  'html[data-theme="light"] .x{color:#123456}', []);
check('custom property with a literal outside a token block', '.card{--accent:#ffd866}', ['--accent:#ffd866']);
check('shadows, filters and masks are not text or panel colours',
  '.a{box-shadow:0 2px 8px rgba(0,0,0,.4);text-shadow:0 0 2px #000;filter:drop-shadow(0 0 4px #fff);mask-image:linear-gradient(#000,transparent)}', []);
check('print styles are theme-independent', '@media print{body{background:#fff;color:#000}}', []);
check('nested @media still checked', '@media (max-width:600px){.a{color:#abc}}', ['color:#abc']);
check('black scrim behind an overlay is allowed', '.backdrop{background:rgba(0,0,0,.45)}', []);
check('faint black wash is theme-sensitive', '.foot{background:rgba(0,0,0,0.22)}', ['background:rgba(0,0,0,0.22)']);
check('var() fallback literal is flagged (dead or wrong)', 'a{color:var(--mute,#8c9aa6)}', ['color:#8c9aa6']);
check('comments ignored', '/* color:#fff */ a{color:var(--ink)}', []);
check('hex inside url() is not a colour', '.a{background:url(#grad)}', []);

if (failures) {
  console.error(`test-theme-literals: ${failures} failure(s)`);
  process.exit(1);
}
console.log('test-theme-literals: ok');
