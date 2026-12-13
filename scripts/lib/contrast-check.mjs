// ABOUTME: In-browser readability check for Playwright: finds visible text (HTML and SVG <text>) whose colour has too
// ABOUTME: little contrast against the effective background behind it. Used by test-browser-smoke.mjs per theme.
//
// How the background is found:
//   - HTML text: the element's own background-color composited over its
//     ancestors' (alpha layers blend; a gradient counts as the average of its
//     stops; a url() background image is unknown, so its text is skipped).
//   - SVG <text>: the filled shapes painted before it in the same <svg> that
//     contain a sample point (isPointInFill, in each shape's own user space),
//     composited in paint order over the <svg>'s HTML background, at five
//     points along the text's midline; the median sample decides. A stroke
//     halo (paint-order: stroke, width >= 1.5px) is the background.
// Opacity on the element and its ancestors fades the text toward that
// background. Hidden, clipped (screen-reader-only), zero-size, off-page and
// emoji-only text is skipped: it is not text a reader is asked to read.
//
// Known limits (why the threshold is a floor for "unreadable", not WCAG AA):
// DOM ancestry is not paint order for positioned overlays, five midline
// samples stand in for a text's whole box, and canvas/image backgrounds are
// not sampled.
// test-browser-smoke.mjs fails a page on any hit, in every theme. When the
// check flags text a reader does not need, the fix is a narrow rule here with
// a fixture in test-contrast-check.mjs, never an exemption for a page.

export const MIN_RATIO = 3;

/**
 * Unreadable text on the page as loaded right now. Resolves to
 * [{ id, sel, text, fg, bg, ratio }], one per element (KaTeX formulas are
 * reported once, at their .katex root).
 */
export function findUnreadableText(page, { minRatio = MIN_RATIO } = {}) {
  return page.evaluate(inPage, { minRatio });
}

function inPage({ minRatio }) {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const cx = canvas.getContext('2d', { willReadFrequently: true });
  const colorCache = new Map();
  function parse(str) {
    if (!str || str === 'none' || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    if (colorCache.has(str)) return colorCache.get(str);
    let c = null;
    const m = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    if (m) {
      const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4];
      c = { r: +m[1], g: +m[2], b: +m[3], a };
    } else {
      // color(srgb …) from color-mix, named colours, etc.: let the canvas parse it.
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = '#000';
      cx.fillStyle = str;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      c = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    }
    colorCache.set(str, c);
    return c;
  }
  function over(top, bottom) {
    const a = top.a + bottom.a * (1 - top.a);
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
    const ch = (k) => (top[k] * top.a + bottom[k] * bottom.a * (1 - top.a)) / a;
    return { r: ch('r'), g: ch('g'), b: ch('b'), a };
  }
  function lum({ r, g, b }) {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function ratio(a, b) {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  }
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
    + (c.a < 1 ? `/${c.a.toFixed(2)}` : '');
  const STOP_RE = /(rgba?\([^)]*\)|color\([^)]*\))/g;
  function averageStops(list) {
    if (!list.length) return null;
    const s = list.reduce((acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b, a: acc.a + c.a }), { r: 0, g: 0, b: 0, a: 0 });
    return { r: s.r / list.length, g: s.g / list.length, b: s.b / list.length, a: s.a / list.length };
  }

  const WHITE = { r: 255, g: 255, b: 255, a: 1 };
  const bgMemo = new Map();
  // Effective opaque background of an HTML element, or null when unknowable.
  function htmlBg(el) {
    if (!el) return WHITE;
    if (bgMemo.has(el)) return bgMemo.get(el);
    // Inside an <svg>, only the root has a CSS box; HTML in a <foreignObject>
    // sits on whatever the drawing painted under it.
    if (el.namespaceURI === SVGNS && el.localName !== 'svg') {
      let v;
      if (el.localName === 'foreignObject') {
        const r = el.getBoundingClientRect();
        v = svgBg(el, r.left + r.width / 2, r.top + r.height / 2);
      } else v = htmlBg(el.parentElement);
      bgMemo.set(el, v);
      return v;
    }
    const below = el.parentElement ? htmlBg(el.parentElement) : WHITE;
    let result = below;
    if (below) {
      const cs = getComputedStyle(el);
      let own = parse(cs.backgroundColor);
      const img = cs.backgroundImage;
      if (img && img !== 'none') {
        if (/url\(/.test(img)) result = null;
        else {
          const avg = averageStops((img.match(STOP_RE) || []).map(parse));
          if (avg) own = over(avg, own);
        }
      }
      if (result) result = own.a > 0 ? over(own, below) : below;
    }
    bgMemo.set(el, result);
    return result;
  }

  const opMemo = new Map();
  function opacityOf(el) {
    if (!el || el.nodeType !== 1) return 1;
    if (opMemo.has(el)) return opMemo.get(el);
    const v = parseFloat(getComputedStyle(el).opacity) * opacityOf(el.parentElement);
    opMemo.set(el, v);
    return v;
  }

  const clipMemo = new Map();
  // Screen-reader-only and similar: clipped to (nearly) nothing by an ancestor.
  function clipped(el) {
    if (!el || el === document.body) return false;
    if (clipMemo.has(el)) return clipMemo.get(el);
    let v = false;
    if (el.namespaceURI !== 'http://www.w3.org/2000/svg') {
      const cs = getComputedStyle(el);
      if (cs.clip && cs.clip !== 'auto') v = true;
      else if (cs.overflow !== 'visible') {
        const r = el.getBoundingClientRect();
        if (r.width * r.height <= 4) v = true;
      }
    }
    v = v || clipped(el.parentElement);
    clipMemo.set(el, v);
    return v;
  }

  const NOT_PAINTED = 'defs,clipPath,mask,marker,pattern,symbol,linearGradient,radialGradient,filter';
  const shapeCache = new Map();
  function shapesOf(svg) {
    if (shapeCache.has(svg)) return shapeCache.get(svg);
    const list = [];
    for (const s of svg.querySelectorAll('rect,circle,ellipse,path,polygon,polyline')) {
      if (s.closest(NOT_PAINTED)) continue;
      const cs = getComputedStyle(s);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      let fill = null;
      if (/url\(/.test(cs.fill)) {
        const id = cs.fill.match(/url\(["']?#([^"')]+)/)?.[1];
        const grad = id && document.getElementById(id);
        fill = grad ? averageStops([...grad.querySelectorAll('stop')].map((st) => {
          const sc = getComputedStyle(st);
          const c = parse(sc.stopColor);
          return { ...c, a: c.a * parseFloat(sc.stopOpacity || 1) };
        })) : null;
      } else fill = parse(cs.fill);
      if (!fill || fill.a === 0) continue;
      const a = fill.a * parseFloat(cs.fillOpacity) * opacityOf(s) / opacityOf(svg);
      if (a <= 0.02) continue;
      const r = s.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      list.push({ el: s, color: { ...fill, a }, rect: r });
    }
    shapeCache.set(svg, list);
    return list;
  }
  function svgBg(text, x, y) {
    let root = text.ownerSVGElement;
    while (root && root.parentElement && root.parentElement.closest('svg') && !root.parentElement.closest('foreignObject')) {
      root = root.parentElement.closest('svg');
    }
    let bg = htmlBg(root.parentElement);
    if (!bg) return null;
    const rootOwn = parse(getComputedStyle(root).backgroundColor);
    if (rootOwn.a > 0) bg = over(rootOwn, bg);
    for (const { el, color, rect: r } of shapesOf(root)) {
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      if (!(text.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
      if (el.contains(text)) continue;
      const ctm = el.getScreenCTM();
      if (!ctm) continue;
      const p = new DOMPoint(x, y).matrixTransform(ctm.inverse());
      let inside = false;
      try { inside = el.isPointInFill(p); } catch { inside = false; }
      if (inside) bg = over(color, bg);
    }
    return bg;
  }

  function describe(el) {
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 4; e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { s += '#' + e.id; parts.unshift(s); break; }
      const cls = typeof e.className === 'string' ? e.className.trim().split(/\s+/)[0] : e.className?.baseVal?.split(/\s+/)[0];
      if (cls) s += '.' + cls;
      parts.unshift(s);
    }
    const host = el.closest('[id]');
    return parts.join(' > ') + (host && !parts[0].includes('#') ? ` (in #${host.id})` : '');
  }

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TITLE', 'OPTION', 'DESC', 'METADATA']);
  const EMOJI_ONLY = /^[\s\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]*$/u;
  // Separator glyphs between items (breadcrumb dots, arrows on link cards) are
  // drawn faint on purpose and carry no information of their own.
  const SEPARATOR_ONLY = /^[\s·•‧∙⋅|/\\—–\-→←↑↓↗↘›‹»«:,.;]*$/u;
  const docW = document.documentElement.scrollWidth;
  const docH = document.documentElement.scrollHeight;
  const seen = new Set();
  const hits = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const raw = n.data;
    if (!raw.trim() || EMOJI_ONLY.test(raw) || SEPARATOR_ONLY.test(raw)) continue;
    let el = n.parentElement;
    if (!el || SKIP_TAGS.has(el.tagName.toUpperCase()) || el.closest('.katex-mathml')) continue;
    const report = el.closest('.katex') || el;
    if (seen.has(report)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (clipped(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rect = range.getBoundingClientRect();
    if (rect.width * rect.height < 4) continue;
    const absX = rect.left + scrollX, absY = rect.top + scrollY;
    if (absX + rect.width <= 0 || absY + rect.height <= 0 || absX >= docW || absY >= docH) continue;

    const cs = getComputedStyle(el);
    const isSvg = el.namespaceURI === SVGNS;
    let fgRaw;
    if (isSvg) {
      if (/url\(/.test(cs.fill)) continue;
      fgRaw = parse(cs.fill);
      if (fgRaw.a === 0) fgRaw = parse(cs.stroke);
      fgRaw = { ...fgRaw, a: fgRaw.a * parseFloat(cs.fillOpacity) };
    } else {
      fgRaw = parse(cs.webkitTextFillColor || cs.color);
    }
    if (fgRaw.a === 0) continue;
    const midY = rect.top + rect.height / 2;
    let bgs;
    if (isSvg) {
      // A label can straddle shapes (a caption whose centre lands on a dot,
      // a number spilling out of its cell), so SVG text is sampled at five
      // points along its midline and judged by the median: the background
      // behind most of the text.
      const t = el.closest('text') || el;
      bgs = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => svgBg(t, rect.left + rect.width * f, midY));
      if (bgs.some((b) => !b)) continue;
      if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) >= 1.5 && /^stroke/.test(cs.paintOrder)) {
        const st = parse(cs.stroke);
        bgs = bgs.map((b) => over({ ...st, a: st.a * parseFloat(cs.strokeOpacity) }, b));
      }
    } else {
      const b = htmlBg(el);
      if (!b) continue;
      bgs = [b];
    }
    const judged = bgs.map((b) => {
      const f = over({ ...fgRaw, a: fgRaw.a * opacityOf(el) }, b);
      return { fg: f, bg: b, r: ratio(f, b) };
    }).sort((x, y) => x.r - y.r);
    const { fg, bg, r } = judged[(judged.length - 1) >> 1];
    seen.add(report);
    if (r < minRatio) {
      hits.push({
        id: report.id || '',
        sel: describe(report),
        text: (report.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60),
        fg: hex(fg), bg: hex(bg), ratio: Math.round(r * 100) / 100,
      });
    }
  }
  return hits;
}
