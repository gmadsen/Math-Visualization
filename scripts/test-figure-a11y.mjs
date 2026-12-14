#!/usr/bin/env node
// ABOUTME: Unit tests for scripts/lib/figure-a11y.mjs: widget figures get role + aria-label on the element,
// ABOUTME: operated SVGs get role="group", TeX in names is flattened, and the transform is idempotent.

import { labelFigures, speakableTex } from './lib/figure-a11y.mjs';

const failures = [];
function check(name, got, want) {
  if (got === want) console.log(`  ok  ${name}`);
  else {
    failures.push(name);
    console.log(`  FAIL ${name}\n       got:  ${JSON.stringify(got)}\n       want: ${JSON.stringify(want)}`);
  }
}

const hd = '<div class="hd"><div class="ttl">Gauss map</div><div class="hint">drag</div></div>';

check('root <title> becomes aria-label and is removed',
  labelFigures(`${hd}<svg id="s" viewBox="0 0 10 10"><title>Normals on a torus</title></svg>`),
  `${hd}<svg id="s" viewBox="0 0 10 10" role="img" aria-label="Normals on a torus"></svg>`);

check('no <title>: named by the widget title',
  labelFigures(`${hd}<svg viewBox="0 0 10 10"><g></g></svg>`),
  `${hd}<svg viewBox="0 0 10 10" role="img" aria-label="Gauss map"><g></g></svg>`);

check('no widget title: fallback name',
  labelFigures('<svg viewBox="0 0 1 1"></svg>', { fallbackName: 'Section' }),
  '<svg viewBox="0 0 1 1" role="img" aria-label="Section"></svg>');

check('canvas is named too',
  labelFigures(`${hd}<canvas id="c" width="10" height="10"></canvas>`),
  `${hd}<canvas id="c" width="10" height="10" role="img" aria-label="Gauss map"></canvas>`);

check('existing aria-label kept, duplicate <title> dropped',
  labelFigures('<svg aria-label="A"><title>B</title><path/></svg>'),
  '<svg aria-label="A" role="img"><path/></svg>');

check('aria-labelledby and aria-hidden figures keep their attributes',
  labelFigures('<svg aria-labelledby="t"></svg><svg aria-hidden="true"></svg>'),
  '<svg aria-labelledby="t"></svg><svg aria-hidden="true"></svg>');

check('nested svg is not labelled separately',
  labelFigures('<svg viewBox="0 0 1 1"><title>Outer</title><svg x="1"></svg></svg>'),
  '<svg viewBox="0 0 1 1" role="img" aria-label="Outer"><svg x="1"></svg></svg>');

check('svg inside a script, comment or button is left alone',
  labelFigures('<script>s.innerHTML="<svg></svg>"</script><!-- <svg></svg> --><button><svg></svg>go</button>'),
  '<script>s.innerHTML="<svg></svg>"</script><!-- <svg></svg> --><button><svg></svg>go</button>');

check('pointer listener in the script: role="group"',
  labelFigures('<svg><title>T</title></svg>', { script: "svg.addEventListener('pointerdown', f)" }),
  '<svg role="group" aria-label="T"></svg>');

check('click on a drawn shape: role="group"',
  labelFigures('<svg><title>T</title></svg>', { script: "g.addEventListener('click', f)" }),
  '<svg role="group" aria-label="T"></svg>');

check('click on a button only: role="img"',
  labelFigures('<svg><title>T</title></svg>', { script: "resetBtn.addEventListener('click', f)" }),
  '<svg role="img" aria-label="T"></svg>');

check('grab cursor on the svg: role="group"',
  labelFigures('<svg style="cursor:grab"><title>T</title></svg>'),
  '<svg style="cursor:grab" role="group" aria-label="T"></svg>');

check('focusable child: role="group"',
  labelFigures('<svg><title>T</title><circle tabindex="0"/></svg>'),
  '<svg role="group" aria-label="T"><circle tabindex="0"/></svg>');

check('authored role="img" on an operated figure becomes group',
  labelFigures('<svg role="img" aria-label="A"></svg>', { script: "el.addEventListener('click', f)" }),
  '<svg role="group" aria-label="A"></svg>');

check('name is attribute-escaped',
  labelFigures('<svg><title>the "dual" map &amp; more</title></svg>'),
  '<svg role="img" aria-label="the &quot;dual&quot; map &amp; more"></svg>');

{
  const once = labelFigures(`${hd}<svg viewBox="0 0 10 10"><title>T</title></svg><canvas></canvas>`, { script: 'svg.onclick = f' });
  check('idempotent', labelFigures(once, { script: 'svg.onclick = f' }), once);
}

check('TeX flattened: blackboard, sqrt, font commands',
  speakableTex('Ring of integers of $\\mathbb{Q}(\\sqrt{d})$'), 'Ring of integers of ℚ(√d)');
check('TeX flattened: arrows and fonts', speakableTex('Functor $\\mathbf{2}\\to\\mathsf{Set}$'), 'Functor 2→Set');
check('TeX flattened: escaped braces survive', speakableTex('$\\{1, 2\\}$ and $\\mathcal{O}_K$'), '{1, 2} and O_K');

if (failures.length) {
  console.error(`\ntest-figure-a11y: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\ntest-figure-a11y: all assertions passed.');
