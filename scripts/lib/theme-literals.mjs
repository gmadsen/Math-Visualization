// ABOUTME: Finds theme-insensitive colour literals in a CSS string: hex / rgb() / hsl() / named colours used for text,
// ABOUTME: backgrounds, borders or SVG paint outside a token block; and copies of the dark palette in widget code. For color-vars.mjs --gate.
//
// A literal there renders the same in the dark, light and high-contrast
// themes, which is how white headings ended up on the light theme's paper.
// The fix is a palette or role token (css/notebook.css :root), or a
// color-mix() of tokens.
//
// Deliberately allowed:
//   - token blocks: rules whose selector is :root or mentions data-theme or
//     data-scheme (that is where per-theme and per-scheme values are defined);
//   - @media print (print styles are theme-independent by nature);
//   - box-shadow / text-shadow / filter / mask: depth and masking, not the
//     colour of text or of the panel behind it;
//   - rgba(0,0,0,a) backgrounds with a >= 0.3: overlay scrims that dim
//     whatever is underneath, in any theme.

const PAINT_PROPS = /^(color|background(-color)?|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|fill|stroke|stop-color|flood-color|lighting-color|text-decoration(-color)?|caret-color|accent-color|column-rule(-color)?|--[\w-]+)$/;
const NAMED = 'white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|silver|navy|teal|maroon|olive|lime|aqua|fuchsia|cyan|magenta|gold|brown|beige|ivory|khaki|indigo|violet|crimson|coral|salmon|tomato|darkgr[ae]y|lightgr[ae]y|whitesmoke|gainsboro';
const LITERAL_RE = new RegExp(`#[0-9a-fA-F]{3,8}\\b|\\b(?:rgba?|hsla?)\\([^)]*\\)|\\b(?:${NAMED})\\b`, 'gi');

function blank(s) {
  return s.replace(/[^\n]/g, ' ');
}

/**
 * [{ selector, property, literal, offset }] for every flagged literal in
 * `css`; offset indexes into `css`.
 */
export function themeLiterals(css) {
  // Comments and url(...) contents can hold '#…' that is not a colour.
  const masked = css
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/url\([^)]*\)/gi, blank)
    .replace(/(["'])(?:(?!\1)[^\\\n]|\\.)*\1/g, blank);
  const hits = [];
  walk(masked, 0, masked.length, [], hits);
  return hits;
}

function walk(css, from, to, outer, hits) {
  let i = from;
  let selStart = from;
  while (i < to) {
    const ch = css[i];
    if (ch === '{') {
      let depth = 1;
      let j = i + 1;
      while (j < to && depth > 0) {
        if (css[j] === '{') depth++;
        else if (css[j] === '}') depth--;
        if (depth > 0) j++;
      }
      const selector = css.slice(selStart, i).trim().replace(/\s+/g, ' ');
      const ctx = [...outer, selector];
      if (selector.startsWith('@')) {
        if (!/^@media\b[^{]*\bprint\b/i.test(selector) && !/^@(keyframes|font-face)/i.test(selector)) {
          walk(css, i + 1, j, ctx, hits);
        }
      } else if (!ctx.some((s) => s.includes(':root') || s.includes('data-theme') || s.includes('data-scheme'))) {
        declarations(css, i + 1, j, selector, hits);
      }
      i = j + 1;
      selStart = i;
      continue;
    }
    if (ch === ';' || ch === '}') selStart = i + 1;
    i++;
  }
}

function declarations(css, from, to, selector, hits) {
  const body = css.slice(from, to);
  const declRe = /([-\w]+)\s*:([^;]*)/g;
  for (let m; (m = declRe.exec(body));) {
    const property = m[1].toLowerCase();
    if (!PAINT_PROPS.test(property)) continue;
    const valueStart = from + m.index + m[0].indexOf(':') + 1;
    // Token names (var(--blue)) are not named colours.
    const value = m[2].replace(/--[\w-]+/g, blank);
    for (const lit of value.matchAll(LITERAL_RE)) {
      if (isScrim(property, lit[0])) continue;
      hits.push({ selector, property, literal: lit[0], offset: valueStart + lit.index });
    }
  }
}

function isScrim(property, literal) {
  if (!property.startsWith('background')) return false;
  const m = literal.match(/^rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([\d.]+)\s*\)$/i);
  return !!m && parseFloat(m[1]) >= 0.3;
}

/**
 * Copies of the dark palette's own values in widget markup or script `source`:
 * a palette hex, or an rgb()/rgba() of the same colour (`rgba(255,216,102,0.18)`,
 * a template literal's alpha included). Each has an exact token form, and
 * written out it keeps the dark theme's luminous accent on the light theme's
 * paper, where washes and hairlines disappear. Other literals (heatmap ramps,
 * outlines in black) are not flagged: whether they are wrong depends on what
 * they paint. `palette` maps token name to dark hex. Comments are ignored.
 * Returns [{ literal, token, offset }].
 */
export function paletteCopies(source, palette) {
  const masked = source
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, (m, lead) => lead + blank(m.slice(lead.length)));
  const byRgb = new Map(Object.entries(palette).map(([token, hex]) => {
    const n = parseInt(hex.slice(1), 16);
    return [`${n >> 16},${(n >> 8) & 255},${n & 255}`, token];
  }));
  const byHex = new Map(Object.entries(palette).map(([token, hex]) => [hex.toLowerCase(), token]));
  const hits = [];
  for (const m of masked.matchAll(/(?<![&\w])#[0-9a-fA-F]{6}(?![-\w])|\brgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,[^)`]*)?\)/g)) {
    const token = m[1] === undefined ? byHex.get(m[0].toLowerCase()) : byRgb.get(`${m[1]},${m[2]},${m[3]}`);
    if (token) hits.push({ literal: m[0], token, offset: m.index });
  }
  return hits;
}
