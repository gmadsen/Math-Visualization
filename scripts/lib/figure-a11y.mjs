// ABOUTME: Gives every figure (<svg>, <canvas>) in a widget's markup an accessible name held in attributes on the
// ABOUTME: element itself, so a widget script that clears and redraws its figure cannot delete the text alternative.
//
// Why attributes and not <title>: most widget scripts clear their SVG before
// drawing (`svg.innerHTML = ''`, replaceChildren, a removeChild loop), which
// deletes a <title> child; attributes on the <svg> survive. So each figure
// gets `role` + `aria-label`, and the root <title> child it was named by is
// removed: with both, Chrome announces the name twice (title becomes the
// description) and the two can drift apart. The <title>'s only other job, a
// hover tooltip repeating the widget title shown just above, is not worth
// keeping.
//
// Role: `img` for a picture. An SVG the reader operates (focusable or link
// children, a pointer cursor or touch-action:none on it, or a widget script
// that listens for pointer/mouse/touch presses or gives shapes a pointer or
// grab cursor) gets `group` instead, because
// `img` makes its children presentational and would prune clickable or
// focusable shapes from the accessibility tree. Not `application`: that turns
// off a screen reader's browse mode and promises complete keyboard handling,
// which no widget here implements (WAI-ARIA APG: use it sparingly).
//
// Name, first found: an existing aria-label; the figure's root <title> text;
// the widget's .ttl text; `fallbackName`. A figure with aria-labelledby or
// aria-hidden="true" is left alone apart from dropping a root <title>.
//
// Used by scripts/lib/render-doc.mjs on every registry widget's rendered
// markup and by scripts/fix-a11y.mjs on hand-written markup, so the two can
// never disagree. Pure string transform; idempotent.

const OPEN_TAG = /<(svg|canvas)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|<\/svg\s*>/gi;
// Signs in a script that the figure is operated: press listeners, the 3D drag
// helper, shapes given a pointer/grab cursor, or a click listener on the SVG
// or on a drawn shape. Shape variables are matched by the names the corpus
// uses for them (el, g, c, node, hit…); button handlers do not match.
const POINTER_SCRIPT = new RegExp([
  String.raw`\b(?:pointerdown|mousedown|touchstart)\b`,
  'make3DDraggable',
  String.raw`cursor['"]?\s*[:,=]\s*['"]?\s*(?:pointer|grab|move|crosshair)`,
  String.raw`\b(?:svg\w*|el|g|c|t|r|h|ln|lbl|box|node\w*|dot\w*|circle|rect|path|shape\w*|cell\w*|vert\w*|edge\w*|arrow\w*|hit\w*|pt|point\w*)\s*\.\s*(?:addEventListener\(\s*['"](?:click|dblclick|contextmenu)|onclick\s*=)`,
].join('|'), 'i');
const POINTER_STYLE = /cursor\s*:\s*(?:grab|grabbing|move|pointer|crosshair|[a-z-]*resize)\b|touch-action\s*:\s*none/i;
const FOCUSABLE_CHILD = /\btabindex\s*=\s*["']?(?!-)|<a\b|\brole\s*=\s*["'](?:button|link|slider|checkbox|radio|option|menuitem)["']/i;

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[2] ?? m[3]) : null;
}

function stripTags(s) {
  return s.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

// A name is announced, not typeset, so TeX in a title ("Ring of integers of
// $\mathbb{Q}(\sqrt{d})$") is flattened to the Unicode a reader would write
// ("Ring of integers of ℚ(√d)"). Covers the commands that occur in widget
// titles; any other \command loses only its backslash.
const TEX_SYMBOLS = {
  to: '→', rightarrow: '→', leftarrow: '←', leftrightarrow: '↔', Rightarrow: '⇒', mapsto: '↦', hookrightarrow: '↪',
  twoheadrightarrow: '↠', times: '×', otimes: '⊗', oplus: '⊕', cdot: '·', cdots: '⋯', ldots: '…', dots: '…', circ: '∘',
  le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠', approx: '≈', sim: '∼', simeq: '≃', cong: '≅', equiv: '≡',
  in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅',
  infty: '∞', partial: '∂', nabla: '∇', sum: '∑', prod: '∏', int: '∫', oint: '∮', sqrt: '√', pm: '±', mid: '|',
  lvert: '|', rvert: '|', vert: '|', lVert: '‖', rVert: '‖', Vert: '‖', langle: '⟨', rangle: '⟩', ell: 'ℓ', hbar: 'ℏ',
  forall: '∀', exists: '∃', neg: '¬', wedge: '∧', vee: '∨', perp: '⊥', star: '⋆', dagger: '†', prime: '′',
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ',
  vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ',
  phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ',
  Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
};
const BLACKBOARD = { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', P: 'ℙ', H: 'ℍ', F: '𝔽', A: '𝔸', E: '𝔼', T: '𝕋', G: '𝔾', K: '𝕂' };

export function speakableTex(text) {
  const escaped = [];
  return text
    .replace(/\\([{}$%&#_])/g, (_, c) => `\u0000${escaped.push(c) - 1}\u0000`)
    .replace(/\\mathbb\{?([A-Z])\}?/g, (_, c) => BLACKBOARD[c] || c)
    .replace(/\\(?:mathrm|mathbf|mathsf|mathit|mathcal|mathfrak|mathscr|operatorname|text|textrm|textbf|boldsymbol)\b\s*/g, '')
    .replace(/\\(left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\([A-Za-z]+)/g, (_, w) => TEX_SYMBOLS[w] ?? w)
    .replace(/\\[,;:! ]/g, ' ')
    .replace(/\$|\\\(|\\\)|\\\[|\\\]|[{}]/g, '')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => escaped[i])
    .replace(/\s+/g, ' ')
    .trim();
}

function attrValue(text) {
  return speakableTex(text).replace(/"/g, '&quot;');
}

// Byte ranges whose markup is not a live figure of this widget: script and
// template source, comments, and buttons (an icon in a button is named by
// the button).
function inertRanges(html) {
  const out = [];
  const re = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<template\b[\s\S]*?<\/template\s*>|<button\b[\s\S]*?<\/button\s*>/gi;
  let m;
  while ((m = re.exec(html))) out.push([m.index, m.index + m[0].length]);
  return out;
}

function widgetTitle(html) {
  const m = html.match(/<(span|div|h3|h4)\b[^>]*\bclass=["'][^"']*\bttl\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/i);
  return m ? stripTags(m[2]) : '';
}

/**
 * Label every top-level <svg> and <canvas> in `html` (one widget's markup).
 * `script` is the widget's driving script, read only to tell an operated
 * figure from a picture. Returns the new markup.
 */
export function labelFigures(html, { script = '', fallbackName = 'Widget illustration' } = {}) {
  const inert = inertRanges(html);
  const isInert = (i) => inert.some(([a, b]) => i >= a && i < b);
  const ttl = widgetTitle(html);
  const pointerScript = POINTER_SCRIPT.test(script);

  // Locate top-level figures first, then patch from the end.
  const figures = [];
  let depth = 0;
  let open = null;
  OPEN_TAG.lastIndex = 0;
  let m;
  while ((m = OPEN_TAG.exec(html))) {
    if (isInert(m.index)) continue;
    const end = m.index + m[0].length;
    if (!m[1]) { // </svg>
      if (depth > 0 && --depth === 0 && open) { open.innerEnd = m.index; figures.push(open); open = null; }
      continue;
    }
    const tag = m[1].toLowerCase();
    if (tag === 'canvas') {
      if (depth === 0) figures.push({ tag, start: m.index, openEnd: end, attrs: m[2], selfClose: m[3], innerEnd: end });
      continue;
    }
    if (m[3]) { // <svg …/>
      if (depth === 0) figures.push({ tag, start: m.index, openEnd: end, attrs: m[2], selfClose: m[3], innerEnd: end });
      continue;
    }
    if (depth++ === 0) open = { tag, start: m.index, openEnd: end, attrs: m[2], selfClose: '' };
  }

  let out = html;
  for (const f of figures.reverse()) {
    const openTag = `<${f.tag}${f.attrs}${f.selfClose}>`;
    let inner = out.slice(f.openEnd, f.innerEnd);
    let titleText = '';
    const t = f.tag === 'svg' && inner.match(/^(\s*)<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
    if (t) {
      titleText = stripTags(t[2]);
      inner = t[1] + inner.slice(t[0].length);
    }
    let attrs = f.attrs;
    const role = attr(openTag, 'role');
    const decorative = (attr(openTag, 'aria-hidden') || '').toLowerCase() === 'true' || role === 'none' || role === 'presentation';
    if (!decorative && attr(openTag, 'aria-labelledby') === null) {
      let add = '';
      const operated = f.tag === 'svg' && (pointerScript || POINTER_STYLE.test(openTag) || FOCUSABLE_CHILD.test(inner));
      // An authored role="img" on an operated figure is corrected: it would
      // prune the shapes the reader clicks from the accessibility tree.
      if (role === 'img' && operated) attrs = attrs.replace(/\srole\s*=\s*("img"|'img')/i, ' role="group"');
      else if (role === null) add += ` role="${operated ? 'group' : 'img'}"`;
      if (!(attr(openTag, 'aria-label') || '').trim()) add += ` aria-label="${attrValue(titleText || ttl || fallbackName)}"`;
      if (add) attrs = attrs.replace(/\s+aria-label\s*=\s*(""|'')/i, '').replace(/\s*$/, '') + add;
    }
    out = out.slice(0, f.start) + `<${f.tag}${attrs}${f.selfClose}>` + inner + out.slice(f.innerEnd);
  }
  return out;
}
