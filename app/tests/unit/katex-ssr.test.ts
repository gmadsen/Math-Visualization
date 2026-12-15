// ABOUTME: Unit tests for build-time typesetting: maths KaTeX writes with elements inside a MathML token element
// ABOUTME: still parses, from the HTML typesetHtml returns, with every element under <math> in the MathML namespace.
// @vitest-environment node
// (typesetHtml points the globals `document` and `Node` at its own jsdom copy; the jsdom test environment's are read-only.)
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { typesetHtml } from '../../src/lib/katex-ssr';

const MATHML_NS = 'http://www.w3.org/1998/Math/MathML';

// What the reader's browser does with the page: parse the HTML.
function foreignUnderMath(html: string): string[] {
  const doc = new JSDOM(`<!doctype html><body>${html}`).window.document;
  return [...doc.querySelectorAll('math *')].filter((el) => el.namespaceURI !== MATHML_NS).map((el) => el.localName);
}

describe('typesetHtml', () => {
  it.each([
    ['\\varprojlim_n \\mathbb{Z}/p^n'],
    ['a \\equiv b \\bmod n'],
    ['w \\stackrel{?}{=} e'],
  ])('writes MathML that survives parsing: %s', (tex) => {
    const html = typesetHtml(`<p>Here $${tex}$ is.</p>`, {});
    expect(html).toContain('<math');
    expect(foreignUnderMath(html)).toEqual([]);
  });

  it('leaves the visible rendering alone', () => {
    const html = typesetHtml('<p>$\\varprojlim A$</p>', {});
    expect(html).toContain('<span class="katex-html" aria-hidden="true">');
    expect(html).toMatch(/<mrow><munder accentunder="true">/);
  });
});
