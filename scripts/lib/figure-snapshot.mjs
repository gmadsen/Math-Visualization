// ABOUTME: Draws a topic page's widgets without a browser: runs the rendered page in jsdom and returns the SVG each
// ABOUTME: asked-for widget shows as it opens, made safe to place beside others (ids prefixed, no controls or labels).
//
// The gallery's pictures come from here (scripts/build-gallery.mjs), so they are
// drawn by the widgets' own scripts and follow every change to them. jsdom has
// no layout, canvas or KaTeX: a figure drawn on a canvas, or measured before it
// is drawn, cannot be pictured this way, and the gallery leaves it out.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const SRC = /<script\b[^>]*\bsrc=["']\.\/([^"']+)["'][^>]*>\s*<\/script>/gi;
// What a widget's own script may call. The page's other scripts (quizzes,
// navigation, KaTeX, the concept graph) draw nothing in a widget.
const NEEDED = /^js\/(?:page-helpers(?:-3d)?|widget-[a-z0-9-]+)\.js$/;

function inlineScripts(html, repoRoot) {
  return html
    .replace(/<link\b[^>]*>/gi, '')
    .replace(SRC, (tag, src) => {
      const file = join(repoRoot, src);
      if (/\btype=["']module["']/i.test(tag) || !NEEDED.test(src) || !existsSync(file)) return '';
      return `<script>${readFileSync(file, 'utf8')}</script>`;
    });
}

// A small seeded generator, so a widget that samples draws the same picture
// in every build.
function seededRandom() {
  let s = 0x2f6e2b1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function prepare(window) {
  window.Math.random = seededRandom();
  window.katex = { render() {}, renderToString: () => '' };
  window.renderMathInElement = () => {};
  window.MVQuiz = { init() {} };
  const observer = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  window.IntersectionObserver ??= observer;
  window.ResizeObserver ??= observer;
  window.matchMedia ??= (media) => ({ matches: false, media, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const nothing = () => {};
  window.HTMLCanvasElement.prototype.getContext = function (kind) {
    if (kind !== '2d') return null;
    const image = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
    const own = {
      canvas: this, measureText: () => ({ width: 0 }),
      createLinearGradient: () => ({ addColorStop: nothing }), createRadialGradient: () => ({ addColorStop: nothing }),
      createImageData: image, getImageData: (x, y, w, h) => image(w, h),
    };
    return new Proxy(own, { get: (t, k) => (k in t ? t[k] : nothing), set: (t, k, v) => { t[k] = v; return true; } });
  };
}

const viewBox = (svg) => (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);

/** The widget's main figure: its largest <svg> with a viewBox, or null. */
function mainFigure(widget) {
  let best = null, area = 0;
  for (const svg of widget.querySelectorAll('svg')) {
    const [, , w, h] = viewBox(svg);
    if (w * h > area) { best = svg; area = w * h; }
  }
  return best;
}

// A topic's own css field may style its figures by class. Those rules stay
// behind when the picture moves to another page, so what they say about an
// element is written onto it, later rules over earlier and the element's own
// style over both. (The shared stylesheets are on both pages, and jsdom does
// not load them.)
function ownStyles(svg, copy) {
  const from = [svg, ...svg.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  const said = from.map(() => new Map());
  for (const sheet of svg.ownerDocument.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (!rule.selectorText) continue;
      from.forEach((el, i) => {
        let hit = false;
        try { hit = el.matches(rule.selectorText); } catch { /* a selector jsdom cannot read styles nothing here */ }
        if (hit) for (const prop of Array.from(rule.style)) said[i].set(prop, rule.style.getPropertyValue(prop));
      });
    }
  }
  said.forEach((props, i) => {
    for (const [prop, value] of props) if (!to[i].style.getPropertyValue(prop)) to[i].style.setProperty(prop, value);
  });
}

function cleaned(svg, prefix) {
  const copy = svg.cloneNode(true);
  ownStyles(svg, copy);
  for (const el of copy.querySelectorAll('title, desc, script, foreignObject')) el.remove();
  const ids = new Set();
  for (const el of [copy, ...copy.querySelectorAll('*')]) {
    if (el.id) { ids.add(el.id); el.id = `${prefix}-${el.id}`; }
    for (const { name } of [...el.attributes]) {
      if (/^(on|aria-|data-)|^(tabindex|role|focusable)$/.test(name)) el.removeAttribute(name);
    }
    for (const p of ['cursor', 'transition', 'touch-action']) el.style?.removeProperty(p);
    if (el.getAttribute('style') === '') el.removeAttribute('style');
  }
  const [, , w, h] = viewBox(svg);
  for (const { name } of [...copy.attributes]) {
    if (!['viewBox', 'xmlns', 'fill', 'stroke', 'font-size', 'font-family', 'text-anchor'].includes(name)) copy.removeAttribute(name);
  }
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('width', w);
  copy.setAttribute('height', h);
  return copy.outerHTML
    .replace(/url\((["']|&quot;)?#([^)"'&]+)\1?\)/g, (m, q, id) => (ids.has(id) ? `url(#${prefix}-${id})` : m))
    .replace(/((?:xlink:)?href=")#([^"]+)"/g, (m, attr, id) => (ids.has(id) ? `${attr}#${prefix}-${id}"` : m))
    // A thumbnail is a few hundred pixels wide; more digits are only bytes.
    .replace(/-?\d+\.\d{3,}/g, (n) => String(Math.round(n * 100) / 100))
    .replace(/>\s+</g, '><');
}

/**
 * @param {string} html      a rendered topic page (readTopicPage)
 * @param {string[]|null} ids  widget ids to picture; null for every widget
 * @param {string} prefix    put before each id inside the pictures
 * @returns {Promise<Array<{id:string, title:string, hint:string, svg:string|null, canvas:boolean}>>}
 */
export async function pictureWidgets(html, ids, { repoRoot, prefix }) {
  const dom = new JSDOM(inlineScripts(html, repoRoot), {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: new VirtualConsole(), beforeParse: prepare,
  });
  try {
    await new Promise((r) => setTimeout(r, 30));
    const doc = dom.window.document;
    const widgets = ids ? ids.map((id) => doc.getElementById(id)) : [...doc.querySelectorAll('.widget[id]')];
    return widgets.filter(Boolean).map((w) => {
      const figure = mainFigure(w);
      return {
        id: w.id,
        title: w.querySelector('.ttl')?.innerHTML.trim() ?? '',
        hint: w.querySelector('.hint')?.innerHTML.trim() ?? '',
        svg: figure && cleaned(figure, `${prefix}-${w.id}`),
        canvas: !!w.querySelector('canvas'),
      };
    });
  } finally {
    dom.window.close();
  }
}
