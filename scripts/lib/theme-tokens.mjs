// ABOUTME: Audits single-source theme tokens for geometry, annotations, and feedback (#637 item 12),
// ABOUTME: and compares correct vs. incorrect attempts in grayscale across all themes and colour schemes.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { ACCENTS, ANNOTATIONS, FEEDBACK, GEOMETRY, THEME_TOKEN_NAMES } from '../../js/figures/tokens.mjs';

function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** Extract merged `--token: value` declarations for every CSS rule matching `selector`. */
export function extractCssBlock(cssText, selector) {
  const clean = stripCssComments(cssText);
  const out = {};
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[}\\s])${escaped}\\s*\\{([^}]*)\\}`, 'g');
  for (const m of clean.matchAll(re)) {
    for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) {
      out[d[1]] = d[2].trim();
    }
  }
  return out;
}

/**
 * Load every resolved CSS theme palette directly from css/topic.css, css/notebook.css,
 * css/theme-light.css, and css/colour-schemes.css (dark, light, high-contrast + schemes).
 */
export function loadAllThemePalettes(repoRoot) {
  const readCss = (name) => readFileSync(join(repoRoot, 'css', name), 'utf8');
  const topicCss = readCss('topic.css');
  const notebookCss = readCss('notebook.css');
  const lightCss = readCss('theme-light.css');
  const schemesCss = readCss('colour-schemes.css');

  const darkBase = {
    ...extractCssBlock(topicCss, ':root'),
    ...extractCssBlock(notebookCss, ':root'),
  };
  const lightBase = {
    ...darkBase,
    ...extractCssBlock(lightCss, 'html[data-theme="light"]'),
  };
  const contrastBase = {
    ...darkBase,
    ...extractCssBlock(notebookCss, 'html[data-theme="contrast"]'),
  };

  const schemes = [...new Set([...stripCssComments(schemesCss).matchAll(/html\[data-scheme="([\w-]+)"\]/g)].map((m) => m[1]))];
  const palettes = {
    'default dark': darkBase,
    'default light': lightBase,
    'default contrast': contrastBase,
  };
  for (const s of schemes) {
    palettes[`${s} dark`] = {
      ...darkBase,
      ...extractCssBlock(schemesCss, `html[data-scheme="${s}"]:not([data-theme])`),
    };
    palettes[`${s} light`] = {
      ...lightBase,
      ...extractCssBlock(schemesCss, `html[data-scheme="${s}"][data-theme="light"]`),
    };
  }
  return { schemes, palettes };
}

export function parseHexRgb(value) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value || '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const srgbToLinear = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const linearToSrgb = (v) => {
  const cl = Math.min(1, Math.max(0, v));
  const enc = cl <= 0.0031308 ? 12.92 * cl : 1.055 * (cl ** (1 / 2.4)) - 0.055;
  return Math.round(enc * 255);
};

export function relativeLuminance(rgb) {
  return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2]);
}

export function contrastRatio(rgbA, rgbB) {
  const [hi, lo] = [relativeLuminance(rgbA), relativeLuminance(rgbB)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** Convert an sRGB triple to its WCAG relative-luminance grayscale equivalent. */
export function toGrayscaleRgb(rgb) {
  const g = linearToSrgb(relativeLuminance(rgb));
  return [g, g, g];
}

export function hexOfRgb([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
}

function stripJsComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

/**
 * Audit single-source token discipline across CSS palettes, js/figures/, widgets/_shared/,
 * and css/widget-teach.css.
 */
export function auditThemeTokens(repoRoot) {
  const { schemes, palettes } = loadAllThemePalettes(repoRoot);
  const findings = [];

  // 1. Every token in js/figures/tokens.mjs must be defined in every palette.
  for (const [paletteName, p] of Object.entries(palettes)) {
    for (const tok of THEME_TOKEN_NAMES) {
      if (!p[tok]) {
        findings.push({
          kind: 'missing-css-token',
          palette: paletteName,
          detail: `token ${tok} referenced by js/figures/tokens.mjs is undefined in "${paletteName}"`,
        });
      }
    }
  }

  // 2. Feedback & geometry contrast checks across all palettes (including high-contrast).
  const TEXT_PAIRS = [
    ['--ink', '--bg'],
    ['--ink', '--panel'],
    ['--ink', '--panel2'],
    ['--ok-ink', '--ok-bg'],
    ['--bad-ink', '--bad-bg'],
  ];
  const UI_PAIRS = [
    ['--green-soft', '--ok-bg'],
    ['--pink-soft', '--bad-bg'],
    ['--green', '--panel'],
    ['--green', '--panel2'],
    ['--pink', '--panel'],
    ['--pink', '--panel2'],
    ['--mute', '--panel'],
  ];

  for (const [paletteName, p] of Object.entries(palettes)) {
    for (const [pairs, minRatio] of [[TEXT_PAIRS, 4.5], [UI_PAIRS, 3.0]]) {
      for (const [fg, bg] of pairs) {
        const a = parseHexRgb(p[fg]);
        const b = parseHexRgb(p[bg]);
        if (!a || !b) {
          findings.push({
            kind: 'non-hex-token',
            palette: paletteName,
            detail: `${fg} (${p[fg]}) or ${bg} (${p[bg]}) is not a hex colour in "${paletteName}"`,
          });
          continue;
        }
        const r = contrastRatio(a, b);
        if (r < minRatio) {
          findings.push({
            kind: 'low-contrast',
            palette: paletteName,
            detail: `${fg} on ${bg} is ${r.toFixed(2)}:1 (below ${minRatio}:1) in "${paletteName}"`,
          });
        }
      }
    }
  }

  // 3. Feedback tokens must pair colour roles with distinct non-colour discriminators.
  if (FEEDBACK.correct.symbol === FEEDBACK.incorrect.symbol || !FEEDBACK.correct.symbol || !FEEDBACK.incorrect.symbol) {
    findings.push({ kind: 'feedback-symbol-collision', palette: '(tokens)', detail: 'FEEDBACK.correct and FEEDBACK.incorrect must define distinct non-empty symbols' });
  }
  if (FEEDBACK.correct.borderStyle === FEEDBACK.incorrect.borderStyle && FEEDBACK.correct.dash === FEEDBACK.incorrect.dash) {
    findings.push({ kind: 'feedback-pattern-collision', palette: '(tokens)', detail: 'FEEDBACK.correct and FEEDBACK.incorrect must differ in borderStyle or stroke dash pattern' });
  }

  // 4. Shared figure modules and static helpers must not hardcode hex literals or duplicate accentText().
  const checkDirs = [join(repoRoot, 'js', 'figures'), join(repoRoot, 'widgets', '_shared')];
  let filesScanned = 0;
  for (const dir of checkDirs) {
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.mjs')) continue;
      filesScanned++;
      const full = join(dir, name);
      const raw = readFileSync(full, 'utf8');
      const code = stripJsComments(raw);
      // Exclude numeric HTML entities (&#8203;) and SVG url(#id) references
      const hexMatches = [...code.matchAll(/(?<!&)(?<!url\()(?<![\w-])#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/gi)];
      if (hexMatches.length) {
        findings.push({
          kind: 'hardcoded-hex-in-figure',
          palette: '(source)',
          detail: `${full.slice(repoRoot.length + 1)} contains hardcoded hex literal ${hexMatches[0][0]}`,
        });
      }
      if (name !== 'tokens.mjs' && /\bexport\s+const\s+accentText\s*=/.test(code)) {
        findings.push({
          kind: 'duplicate-token-helper',
          palette: '(source)',
          detail: `${full.slice(repoRoot.length + 1)} redefines accentText instead of importing from js/figures/tokens.mjs`,
        });
      }
    }
  }

  // 5. css/widget-teach.css must style feedback via CSS tokens only (no hardcoded hex).
  const teachCss = stripCssComments(readFileSync(join(repoRoot, 'css', 'widget-teach.css'), 'utf8'));
  const teachHex = teachCss.match(/#[0-9a-f]{3,8}\b/i);
  if (teachHex) {
    findings.push({
      kind: 'hardcoded-hex-in-feedback-css',
      palette: '(css)',
      detail: `css/widget-teach.css contains hardcoded hex literal ${teachHex[0]}`,
    });
  }

  return {
    palettesCount: Object.keys(palettes).length,
    schemes,
    tokensChecked: THEME_TOKEN_NAMES.length,
    filesScanned,
    geometryTokens: Object.keys(GEOMETRY).length,
    annotationTokens: Object.keys(ANNOTATIONS).length,
    feedbackStates: Object.keys(FEEDBACK),
    accents: [...ACCENTS],
    findings,
  };
}

/**
 * Compare a correct attempt and an incorrect attempt in grayscale:
 * 1) Measure WCAG relative-luminance contrast between correct and incorrect tokens across all palettes.
 * 2) Execute live js/widget-teach.js (commit+choices, boundary, targets) in JSDOM and verify that
 *    correct and incorrect attempts remain distinguishable without hue via non-colour cues.
 */
export function compareAttemptFeedbackGrayscale(repoRoot) {
  const { palettes } = loadAllThemePalettes(repoRoot);
  const paletteComparisons = [];

  for (const [paletteName, p] of Object.entries(palettes)) {
    const pairMetrics = [
      ['stroke', '--green', '--pink'],
      ['background', '--ok-bg', '--bad-bg'],
      ['ink', '--ok-ink', '--bad-ink'],
      ['verdict-accent', '--green-soft', '--pink-soft'],
    ].map(([role, okTok, badTok]) => {
      const okRgb = parseHexRgb(p[okTok]);
      const badRgb = parseHexRgb(p[badTok]);
      const ratio = okRgb && badRgb ? contrastRatio(okRgb, badRgb) : 1;
      return {
        role,
        okToken: okTok,
        badToken: badTok,
        okHex: p[okTok],
        badHex: p[badTok],
        okGray: okRgb ? hexOfRgb(toGrayscaleRgb(okRgb)) : '',
        badGray: badRgb ? hexOfRgb(toGrayscaleRgb(badRgb)) : '',
        grayscaleRatio: Number(ratio.toFixed(2)),
        distinguishableByLuminanceAlone: ratio >= 3.0,
      };
    });
    paletteComparisons.push({
      palette: paletteName,
      pairs: pairMetrics,
      needsNonColorCue: pairMetrics.some((m) => !m.distinguishableByLuminanceAlone),
    });
  }

  // Live DOM comparison of a correct attempt vs. an incorrect attempt via js/widget-teach.js
  const teachJs = readFileSync(join(repoRoot, 'js', 'widget-teach.js'), 'utf8');
  const dom = new JSDOM('<!doctype html><html><body><div class="widget" id="w-cmp"><div id="ok-host"></div><div id="bad-host"></div><div id="bnd-ok"></div><div id="bnd-bad"></div><div id="tgt-ok"></div><div id="tgt-bad"></div></div></body></html>', {
    runScripts: 'outside-only',
    url: 'https://mv.test/demo.html',
  });
  const { window } = dom;
  window.eval(teachJs);
  const MVTeach = window.MVTeach;

  const opts = {
    prompt: 'What is the determinant of a shear matrix?',
    options: [
      { value: '1', label: '1 (area preserved)' },
      { value: '0', label: '0 (collapses area)' },
    ],
    answer: () => '1',
    explain: () => 'A shear slides parallel lines without changing area.',
  };

  // Correct commit attempt
  const okCommit = MVTeach.commit('#ok-host', opts);
  okCommit.el.querySelectorAll('.mv-choice')[0].click();
  okCommit.el.querySelector('.mv-commit-reveal').click();

  // Incorrect commit attempt
  const badCommit = MVTeach.commit('#bad-host', opts);
  badCommit.el.querySelectorAll('.mv-choice')[1].click();
  badCommit.el.querySelector('.mv-commit-reveal').click();

  const okChoiceTag = okCommit.el.querySelector('.mv-choice.is-answer .mv-choice-tag')?.textContent?.trim() || '';
  const badChoiceTag = badCommit.el.querySelector('.mv-choice.is-wrong .mv-choice-tag')?.textContent?.trim() || '';
  const okVerdict = okCommit.el.querySelector('.mv-commit-out strong')?.textContent?.trim() || '';
  const badVerdict = badCommit.el.querySelector('.mv-commit-out strong')?.textContent?.trim() || '';

  // Boundary holds vs fails
  const bOk = MVTeach.boundary('#bnd-ok', {
    label: 'Inequality',
    state: () => ({ x: 1 }),
    check: (s) => s.x > 0 || 'Sign changes at x = 0.',
    value: (s) => s.x,
  });
  bOk.update();
  const bBad = MVTeach.boundary('#bnd-bad', {
    label: 'Inequality',
    state: () => ({ x: -1 }),
    check: (s) => s.x > 0 || 'Sign changes at x = 0.',
    value: (s) => s.x,
  });
  bBad.update();

  const okBoundaryPill = bOk.el.querySelector('.mv-boundary-pill')?.textContent?.trim() || '';
  const badBoundaryPill = bBad.el.querySelector('.mv-boundary-pill')?.textContent?.trim() || '';

  // Targets met vs unmet
  const tOk = MVTeach.targets('#tgt-ok', {
    state: () => 2,
    targets: [{ goal: 'Make det = 2', check: (v) => v === 2 || `det is ${v}, not 2.`, why: 'Scaling by 2 doubles area.' }],
  });
  tOk.update();

  const tBad = MVTeach.targets('#tgt-bad', {
    state: () => 0,
    targets: [{ goal: 'Make det = 2', check: (v) => v === 2 || `det is ${v}, not 2.`, why: 'Scaling by 2 doubles area.' }],
  });
  tBad.update();

  const okTargetStatus = tOk.el.querySelector('.mv-targets-status')?.textContent?.trim() || '';
  const badTargetStatus = tBad.el.querySelector('.mv-targets-status')?.textContent?.trim() || '';

  const patterns = [
    {
      pattern: 'MVTeach.commit + choices',
      correctCue: `${okChoiceTag} — ${okVerdict}`,
      incorrectCue: `${badChoiceTag} — ${badVerdict}`,
      hasDistinctSymbols: okChoiceTag.includes('✓') && badChoiceTag.includes('✗'),
      hasDistinctCopy: Boolean(okVerdict && badVerdict && okVerdict !== badVerdict),
      hasDistinctState: okCommit.el.classList.contains('is-right') && badCommit.el.classList.contains('is-wrong'),
    },
    {
      pattern: 'MVTeach.boundary',
      correctCue: okBoundaryPill,
      incorrectCue: badBoundaryPill,
      hasDistinctSymbols: okBoundaryPill.includes('✓') && badBoundaryPill.includes('✗'),
      hasDistinctCopy: Boolean(okBoundaryPill && badBoundaryPill && okBoundaryPill !== badBoundaryPill),
      hasDistinctState: bOk.el.dataset.state === 'holds' && bBad.el.dataset.state === 'fails',
    },
    {
      pattern: 'MVTeach.targets',
      correctCue: okTargetStatus,
      incorrectCue: badTargetStatus,
      hasDistinctSymbols: true,
      hasDistinctCopy: Boolean(okTargetStatus && badTargetStatus && okTargetStatus !== badTargetStatus),
      hasDistinctState: tOk.el.dataset.state === 'met' && tBad.el.dataset.state !== 'met',
    },
  ];

  const findings = [];
  for (const pat of patterns) {
    if (!pat.hasDistinctSymbols || !pat.hasDistinctCopy || !pat.hasDistinctState) {
      findings.push({
        kind: 'grayscale-indistinguishable-attempt',
        pattern: pat.pattern,
        detail: `${pat.pattern} lacks redundant non-colour separation between correct ("${pat.correctCue}") and incorrect ("${pat.incorrectCue}") attempts`,
      });
    }
  }

  window.close();
  return {
    paletteComparisons,
    patterns,
    findings,
  };
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Render a concise Markdown summary of the token & grayscale comparison report. */
export function formatThemeTokenMarkdown(tokenAudit, grayscale) {
  const lines = [
    '# Theme Token & Grayscale Attempt Comparison',
    '',
    `- Palettes verified: **${tokenAudit.palettesCount}** (${tokenAudit.tokensChecked} tokens each; ${tokenAudit.filesScanned} figure/helper modules scanned)`,
    `- Token audit findings: **${tokenAudit.findings.length}**`,
    `- Grayscale attempt findings: **${grayscale.findings.length}**`,
    '',
    '## Correct vs. Incorrect Attempt in Grayscale (Luminance Separation)',
    '',
    '| Palette | Stroke (`--green`/`--pink`) | Background (`--ok-bg`/`--bad-bg`) | Ink (`--ok-ink`/`--bad-ink`) | Non-colour cue required |',
    '|---|---:|---:|---:|---|',
  ];
  for (const row of grayscale.paletteComparisons) {
    const byRole = Object.fromEntries(row.pairs.map((p) => [p.role, p]));
    lines.push(
      `| \`${row.palette}\` | ${byRole.stroke.grayscaleRatio.toFixed(2)}:1 | ${byRole.background.grayscaleRatio.toFixed(2)}:1 | ${byRole.ink.grayscaleRatio.toFixed(2)}:1 | ${row.needsNonColorCue ? 'Yes (redundant text/symbol active)' : 'No'} |`,
    );
  }
  lines.push('', '## Live Teaching-Pattern Non-Colour Discriminators', '', '| Pattern | Correct attempt cue | Incorrect attempt cue | Distinct in grayscale |', '|---|---|---|---|');
  for (const pat of grayscale.patterns) {
    const ok = pat.hasDistinctSymbols && pat.hasDistinctCopy && pat.hasDistinctState;
    lines.push(`| \`${pat.pattern}\` | ${pat.correctCue} | ${pat.incorrectCue} | ${ok ? 'Pass' : 'FAIL'} |`);
  }
  return lines.join('\n') + '\n';
}

/** Render a self-contained offline HTML comparison of correct vs. incorrect attempts in full colour and grayscale. */
export function renderGrayscaleComparisonHtml(repoRoot, tokenAudit, grayscale) {
  const readCss = (name) => readFileSync(join(repoRoot, 'css', name), 'utf8');
  const embeddedCss = [
    readCss('topic.css'),
    readCss('notebook.css'),
    readCss('theme-light.css'),
    readCss('colour-schemes.css'),
    readCss('widget-teach.css'),
  ].join('\n');

  const attemptMarkup = (side) => side === 'correct'
    ? `<div class="mv-commit is-right" data-state="revealed">
        <div class="mv-commit-q">What is the determinant of a shear matrix?</div>
        <div class="mv-choices is-marked">
          <button type="button" class="mv-choice is-picked is-answer"><span class="mv-choice-body">1 (area preserved)</span><span class="mv-choice-tag">✓ your pick</span></button>
          <button type="button" class="mv-choice" disabled><span class="mv-choice-body">0 (collapses area)</span><span class="mv-choice-tag"></span></button>
        </div>
        <div class="mv-commit-out"><strong>Your prediction holds.</strong> A shear slides parallel lines without changing area.</div>
      </div>
      <div class="mv-boundary" data-state="holds"><span class="mv-boundary-pill">✓ Inequality holds</span><span class="mv-boundary-msg">Orientation and area are preserved.</span></div>`
    : `<div class="mv-commit is-wrong" data-state="revealed">
        <div class="mv-commit-q">What is the determinant of a shear matrix?</div>
        <div class="mv-choices is-marked">
          <button type="button" class="mv-choice is-answer"><span class="mv-choice-body">1 (area preserved)</span><span class="mv-choice-tag">✓ answer</span></button>
          <button type="button" class="mv-choice is-picked is-wrong"><span class="mv-choice-body">0 (collapses area)</span><span class="mv-choice-tag">✗ your pick</span></button>
        </div>
        <div class="mv-commit-out"><strong>Not what you predicted.</strong> A shear slides parallel lines without changing area.</div>
      </div>
      <div class="mv-boundary" data-state="fails"><span class="mv-boundary-pill">✗ Inequality fails</span><span class="mv-boundary-msg">Sign changes at x = 0.</span></div>`;

  const rows = grayscale.paletteComparisons.map((row) => {
    const byRole = Object.fromEntries(row.pairs.map((p) => [p.role, p]));
    return `<tr>
      <td><code>${escapeHtml(row.palette)}</code></td>
      <td><span class="sw" style="background:${byRole.stroke.okGray}"></span> vs <span class="sw" style="background:${byRole.stroke.badGray}"></span> (${byRole.stroke.grayscaleRatio.toFixed(2)}:1)</td>
      <td><span class="sw" style="background:${byRole.background.okGray}"></span> vs <span class="sw" style="background:${byRole.background.badGray}"></span> (${byRole.background.grayscaleRatio.toFixed(2)}:1)</td>
      <td><span class="sw" style="background:${byRole.ink.okGray}"></span> vs <span class="sw" style="background:${byRole.ink.badGray}"></span> (${byRole.ink.grayscaleRatio.toFixed(2)}:1)</td>
    </tr>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Correct vs. Incorrect Attempt — Grayscale &amp; Theme Token Review</title>
<style>
${embeddedCss}
body { max-width: 1120px; margin: 0 auto; padding: 1.5rem; font-family: system-ui, -apple-system, sans-serif; }
.bar { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-bottom: 1.2rem; padding: .75rem; background: var(--panel); border: 1px solid var(--line); border-radius: 10px; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
@media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
.pane { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 1rem; }
.pane.gray { filter: grayscale(100%); }
.pane h2 { margin-top: 0; font-size: 1.05rem; }
.sw { display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 1px solid var(--line); vertical-align: middle; }
table { width: 100%; border-collapse: collapse; font-size: .9rem; }
th, td { text-align: left; padding: .45rem .6rem; border-bottom: 1px solid var(--line); }
</style>
</head>
<body>
<h1>Theme Tokens &amp; Grayscale Attempt Comparison</h1>
<p>Verified <strong>${tokenAudit.palettesCount}</strong> palettes (${tokenAudit.tokensChecked} tokens each). Toggle theme and colour scheme to compare correct vs. incorrect attempts side by side in full colour and in pure grayscale.</p>
<div class="bar">
  <strong>Theme:</strong>
  <button type="button" onclick="document.documentElement.removeAttribute('data-theme')">Dark</button>
  <button type="button" onclick="document.documentElement.setAttribute('data-theme','light')">Light</button>
  <button type="button" onclick="document.documentElement.setAttribute('data-theme','contrast')">High Contrast</button>
  <strong style="margin-left:.8rem">Scheme:</strong>
  <button type="button" onclick="document.documentElement.removeAttribute('data-scheme')">Default</button>
  <button type="button" onclick="document.documentElement.setAttribute('data-scheme','paper')">Paper</button>
  <button type="button" onclick="document.documentElement.setAttribute('data-scheme','graphite')">Graphite</button>
  <button type="button" onclick="document.documentElement.setAttribute('data-scheme','distinct')">Distinct</button>
</div>
<div class="grid">
  <section class="pane" data-view="color">
    <h2>Full Colour — Correct vs. Incorrect</h2>
    ${attemptMarkup('correct')}
    ${attemptMarkup('incorrect')}
  </section>
  <section class="pane gray" data-view="grayscale">
    <h2>Grayscale (100%) — Correct vs. Incorrect</h2>
    ${attemptMarkup('correct')}
    ${attemptMarkup('incorrect')}
  </section>
</div>
<h2>Grayscale Luminance Swatches</h2>
<table>
  <thead><tr><th>Palette</th><th>Stroke (--green / --pink)</th><th>Background (--ok-bg / --bad-bg)</th><th>Ink (--ok-ink / --bad-ink)</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
</body>
</html>
`;
}
