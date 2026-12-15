// ABOUTME: Rewrites KaTeX's MathML so it survives HTML parsing: a token element (mi, mo, mn, ms, mtext) that holds
// ABOUTME: elements becomes an mrow. Shared by the app's build-time typesetting and the katex-mathml gate.
//
// Why: KaTeX writes some constructs with elements inside a token element —
// `\varprojlim` as <mi><munder>…</munder></mi>, `\bmod` as <mo><mrow>…</mrow></mo>,
// `\stackrel`, `\vdots`, `\ulcorner`, `\mathop{\mathrm{…}}`. Built by script
// (today's pages) that DOM exists as written. Parsed from HTML (a page
// typeset at build time) it does not: the five token elements are MathML
// text integration points, so the parser creates anything inside them in the
// HTML namespace. The visible maths is unaffected; a screen reader loses the
// formula's structure there.
//
// The rewrite renames such a token to <mrow>, keeping its children and the
// attributes an mrow takes. A token's content model is text, so what its own
// attributes mean (an operator's spacing and stretching, an identifier's
// variant) applies to its text, and a token holding elements has none; the
// meaning lives in the children, which are kept whole. This is also how
// MathJax writes a TeX atom (`\mathop{…}`, `\mathbin{…}`): an <mrow> around
// its contents.
//
// Tag scanner, not a DOM: KaTeX's markup is regular (escaped text, no
// comments, quoted attributes) and this runs once per formula in the gate.

export const TOKEN_ELEMENTS = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);

const MATH_RE = /<math\b[\s\S]*?<\/math>/g;
const TAG_RE = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
// The attributes an <mrow> takes (MathML Core's global ones): what a token's
// attributes keep when it becomes an mrow.
const MROW_ATTR_RE = /\s(?:class|dir|displaystyle|id|mathbackground|mathcolor|mathsize|scriptlevel|style)="[^"]*"/g;
// A token holds an element exactly when the next tag after its open tag opens
// one (only text can come between). The quick test that skips the walk for
// nearly every formula; a match outside <math> only costs the walk.
const HOLDS_ELEMENT_RE = /<(?:mi|mo|mn|ms|mtext)\b[^>]*>[^<]*<[^/]/;

/** `parent>child` for every element directly inside a token element, in the maths of `html`. */
export function nestedTokens(html) {
  const found = [];
  if (!HOLDS_ELEMENT_RE.test(html)) return found;
  for (const math of html.match(MATH_RE) || []) {
    for (const t of tokenHolders(math)) found.push(...t.children.map((c) => `${t.name}>${c}`));
  }
  return found;
}

/** `html` with every token element that holds elements, inside <math>, renamed to <mrow>. */
export function unnestTokenElements(html) {
  if (!HOLDS_ELEMENT_RE.test(html)) return html;
  return html.replace(MATH_RE, (math) => {
    // Splice from the end, so earlier offsets stay valid.
    const edits = tokenHolders(math).flatMap((t) => [
      { at: t.open, text: `<mrow${(t.attrs.match(MROW_ATTR_RE) || []).join('')}>` },
      { at: t.close, text: '</mrow>' },
    ]).sort((a, b) => b.at[0] - a.at[0]);
    let out = math;
    for (const { at: [start, end], text } of edits) out = out.slice(0, start) + text + out.slice(end);
    return out;
  });
}

// Each token element in one <math>…</math> that has element children, in
// document order, with where its open and close tags are.
function tokenHolders(math) {
  const holders = [];
  const stack = [];
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(math))) {
    const [tag, closing, name, attrs, selfClosing] = m;
    if (closing) {
      const frame = stack.pop();
      if (frame.children.length) holders.push({ ...frame, close: [m.index, m.index + tag.length] });
      continue;
    }
    const parent = stack[stack.length - 1];
    if (parent && TOKEN_ELEMENTS.has(parent.name)) parent.children.push(name);
    if (!selfClosing) stack.push({ name, attrs, open: [m.index, m.index + tag.length], children: [] });
  }
  return holders.sort((a, b) => a.open[0] - b.open[0]);
}
