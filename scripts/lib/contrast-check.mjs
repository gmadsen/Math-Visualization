// ABOUTME: In-browser readability check for Playwright: finds visible text (HTML, SVG <text>, text drawn on a canvas) whose
// ABOUTME: colour has too little contrast against what is painted behind it. Used by test-browser-smoke.mjs per theme.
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
//   - Text over a figure it does not live in (an HTML label over a <canvas>
//     or an <svg>, as JSXGraph and Three.js's CSS2DRenderer draw them; an
//     SVG drawn over a canvas, as Plotly's overlay is): five midline samples,
//     each against what is painted there — the CSS backgrounds under the
//     figure, the canvas's pixel or the SVG's filled shapes, then the label's
//     own containers' backgrounds. Figures are canvases and outermost <svg>s
//     of at least 60×40 px earlier in the document than the text.
//   - Text drawn on a 2D canvas (fillText / strokeText, recorded by
//     lib/canvas-recorder.mjs): its paint against the canvas pixels just
//     outside its box, five points above and five below, median of the ten.
// Canvas pixels are read through the recorder: a WebGL canvas can be read
// only because the recorder forces preserveDrawingBuffer, so without it text
// over any canvas is reported not judged (readabilityReport's `unjudged`),
// as is canvas text painted with a gradient or pattern.
// Opacity on the element and its ancestors fades the text toward that
// background. Hidden, clipped (screen-reader-only), zero-size, off-page and
// emoji-only text is skipped: it is not text a reader is asked to read.
//
// Known limits (why the threshold is a floor for "unreadable", not WCAG AA):
// DOM ancestry and document order stand in for paint order (z-index is not
// read), five midline samples stand in for a text's whole box, url() image
// backgrounds are not sampled, and text inside a WebGL scene (a sprite, a
// texture, SDF text) is pixels no check can read: the widget audit lists
// such canvases as not judged.
// test-browser-smoke.mjs fails a page on any hit, in every theme. When the
// check flags text a reader does not need, the fix is a narrow rule here with
// a fixture in test-contrast-check.mjs, never an exemption for a page.

export const MIN_RATIO = 3;

/**
 * Unreadable text on the page as loaded right now. Resolves to
 * [{ id, sel, text, fg, bg, ratio }], one per element (KaTeX formulas are
 * reported once, at their .katex root).
 */
export async function findUnreadableText(page, opts) {
  return (await readabilityReport(page, opts)).hits;
}

/**
 * { hits, unjudged }: hits as findUnreadableText (text drawn on a canvas has
 * canvasText: true, id = the canvas's id, text = the string drawn), and
 * unjudged = [{ id, sel, text, why }] for text whose background could not be
 * read (over a canvas whose pixels are unknown) or whose colour is a gradient
 * or pattern on a canvas: neither passed nor failed.
 */
export function readabilityReport(page, { minRatio = MIN_RATIO } = {}) {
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
      const own = ownBg(el);
      result = own === null ? null : own.a > 0 ? over(own, below) : below;
    }
    bgMemo.set(el, result);
    return result;
  }
  // An element's own background colour (a gradient counts as the average of
  // its stops), or null when it is a url() image, which cannot be known.
  function ownBg(el) {
    const cs = getComputedStyle(el);
    let own = parse(cs.backgroundColor);
    const img = cs.backgroundImage;
    if (img && img !== 'none') {
      if (/url\(/.test(img)) return null;
      const avg = averageStops((img.match(STOP_RE) || []).map(parse));
      if (avg) own = over(avg, own);
    }
    return own;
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
    let bg;
    if (surfacesUnder(root, x, y).length) bg = bgAt(root, x, y);
    else {
      bg = htmlBg(root.parentElement);
      if (!bg) return null;
      const rootOwn = parse(getComputedStyle(root).backgroundColor);
      if (rootOwn.a > 0) bg = over(rootOwn, bg);
    }
    if (!bg || bg === UNSEEN) return bg;
    return shapesOver(root, x, y, bg, text);
  }
  // The filled shapes of an <svg> that contain (x, y), composited over bg in
  // paint order; with `text`, only those painted before it.
  function shapesOver(root, x, y, bg, text) {
    for (const { el, color, rect: r } of shapesOf(root)) {
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      if (text && !(text.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
      if (text && el.contains(text)) continue;
      const ctm = el.getScreenCTM();
      if (!ctm) continue;
      const p = new DOMPoint(x, y).matrixTransform(ctm.inverse());
      let inside = false;
      try { inside = el.isPointInFill(p); } catch { inside = false; }
      if (inside) bg = over(color, bg);
    }
    return bg;
  }

  // Figures other text can be drawn over: canvases and outermost <svg>s at
  // least 60×40 px (an icon beside a label is not a background).
  const surfaces = [...document.querySelectorAll('canvas, svg')]
    .filter((f) => !(f.parentElement && f.parentElement.closest('svg')) && f.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width >= 60 && rect.height >= 40);
  // The surfaces painted under `el` at (x, y), in paint order. Paint order is
  // taken as document order (a figure earlier in the document, overlapped by
  // a later element, is under it), which holds for the overlays the drawing
  // libraries build: labels appended after their <svg> or <canvas>.
  function surfacesUnder(el, x, y) {
    return surfaces.filter(({ el: s, rect: r }) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
      && !s.contains(el) && !el.contains(s) && (el.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING));
  }
  // Returned when a canvas under the text cannot be read: not judged.
  const UNSEEN = { unseen: true };
  const recorder = window.__mvCanvas;
  const pxCanvas = document.createElement('canvas');
  pxCanvas.width = pxCanvas.height = 1;
  const px = pxCanvas.getContext('2d', { willReadFrequently: true });
  // A canvas's pixel at viewport point (x, y): transparent off its bitmap,
  // UNSEEN when its pixels cannot be read. A 2D canvas always can be; a WebGL
  // one only because lib/canvas-recorder.mjs forced preserveDrawingBuffer
  // (without it the buffer reads back blank after the frame is shown).
  function canvasPixel(c, x, y) {
    const kind = recorder ? recorder.kind(c) : undefined;
    if (kind === null) return { r: 0, g: 0, b: 0, a: 0 }; // never drawn on
    if (kind !== '2d' && kind !== 'webgl' && kind !== 'webgl2') return UNSEEN;
    const r = c.getBoundingClientRect();
    const cs = getComputedStyle(c);
    const n = (k) => parseFloat(cs[k]) || 0;
    const x0 = r.left + n('borderLeftWidth') + n('paddingLeft'), y0 = r.top + n('borderTopWidth') + n('paddingTop');
    const W = r.right - n('borderRightWidth') - n('paddingRight') - x0, H = r.bottom - n('borderBottomWidth') - n('paddingBottom') - y0;
    const bx = Math.floor(((x - x0) / W) * c.width), by = Math.floor(((y - y0) / H) * c.height);
    if (bx < 0 || by < 0 || bx >= c.width || by >= c.height) return { r: 0, g: 0, b: 0, a: 0 };
    try {
      px.clearRect(0, 0, 1, 1);
      px.drawImage(c, bx, by, 1, 1, 0, 0, 1, 1);
      const d = px.getImageData(0, 0, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: (d[3] / 255) * opacityOf(c) };
    } catch { return UNSEEN; } // tainted by a cross-origin image
  }
  // Background painted under HTML element `el` at (x, y) when figures lie
  // under it there: the CSS backgrounds down to the nearest ancestor shared
  // with the first figure, the figures in paint order, then the backgrounds
  // of el's own ancestors below that shared one. null: a url() background;
  // UNSEEN: a canvas that cannot be read.
  function bgAt(el, x, y) {
    const under = surfacesUnder(el, x, y);
    if (!under.length) return htmlBg(el);
    let base = under[0].el.parentElement;
    while (base && !base.contains(el)) base = base.parentElement;
    let bg = htmlBg(base);
    const chain = (to) => {
      const path = [];
      for (let e = to; e && e !== base; e = e.parentElement) path.unshift(e);
      for (const e of path) {
        if (!bg) return;
        const own = e.namespaceURI === SVGNS && e.localName !== 'svg' ? { a: 0 } : ownBg(e);
        bg = own === null ? null : own.a > 0 ? over(own, bg) : bg;
      }
    };
    for (const { el: s } of under) {
      chain(s);
      if (!bg) return null;
      if (s.localName === 'canvas') {
        const p = canvasPixel(s, x, y);
        if (p === UNSEEN) return UNSEEN;
        if (p.a > 0) bg = over(p, bg);
      } else bg = shapesOver(s, x, y, bg, null);
    }
    chain(el);
    return bg;
  }
  // Does any figure lie under el within its text box?
  const anyUnder = (el, rect) => surfaces.some(({ el: s, rect: r }) => rect.right > r.left && rect.left < r.right && rect.bottom > r.top && rect.top < r.bottom
    && !s.contains(el) && !el.contains(s) && (el.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING));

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
  const unjudged = [];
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
      if (bgs.includes(UNSEEN)) { seen.add(report); unjudged.push({ id: report.id || '', sel: describe(report), text: (report.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), why: 'over a canvas whose pixels cannot be read' }); continue; }
      if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) >= 1.5 && /^stroke/.test(cs.paintOrder)) {
        const st = parse(cs.stroke);
        bgs = bgs.map((b) => over({ ...st, a: st.a * parseFloat(cs.strokeOpacity) }, b));
      }
    } else if (anyUnder(el, rect)) {
      // Over a canvas or another <svg>: sampled like SVG text, five points
      // along the midline, each against what is painted there.
      bgs = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => bgAt(el, rect.left + rect.width * f, midY));
      if (bgs.some((b) => !b)) continue;
      if (bgs.includes(UNSEEN)) { seen.add(report); unjudged.push({ id: report.id || '', sel: describe(report), text: (report.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), why: 'over a canvas whose pixels cannot be read' }); continue; }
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

  // Text drawn on 2D canvases, as lib/canvas-recorder.mjs recorded it: its
  // paint against the canvas pixels just outside its box (the glyphs cover
  // what is under them), five points along the box's width, above and below,
  // judged by the median of the ten.
  if (recorder) {
    for (const c of document.querySelectorAll('canvas')) {
      if (recorder.kind(c) !== '2d' || !c.width || !c.height) continue;
      if (!c.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || clipped(c)) continue;
      const r = c.getBoundingClientRect();
      const cs = getComputedStyle(c);
      const n = (k) => parseFloat(cs[k]) || 0;
      const x0 = r.left + n('borderLeftWidth') + n('paddingLeft'), y0 = r.top + n('borderTopWidth') + n('paddingTop');
      const W = r.right - n('borderRightWidth') - n('paddingRight') - x0, H = r.bottom - n('borderBottomWidth') - n('paddingBottom') - y0;
      const sx = W / c.width, sy = H / c.height;
      const done = new Set();
      for (const t of recorder.texts(c)) {
        if (EMOJI_ONLY.test(t.text) || SEPARATOR_ONLY.test(t.text)) continue;
        // The part of the box on the bitmap, in viewport px.
        const l = x0 + Math.max(0, t.l) * sx, rr = x0 + Math.min(c.width, t.r) * sx;
        const top = y0 + Math.max(0, t.t) * sy, bot = y0 + Math.min(c.height, t.b) * sy;
        if ((rr - l) * (bot - top) < 4) continue;
        if (rr + scrollX <= 0 || bot + scrollY <= 0 || l + scrollX >= docW || top + scrollY >= docH) continue;
        const key = `${t.text}|${Math.round(t.l)}|${Math.round(t.t)}`;
        if (done.has(key)) continue;
        done.add(key);
        const text = t.text.replace(/\s+/g, ' ').trim().slice(0, 60);
        if (!t.paint) { unjudged.push({ id: c.id || '', sel: describe(c), text, why: 'canvas text painted with a gradient or pattern' }); continue; }
        const paint = parse(t.paint);
        const fgRaw = { ...paint, a: paint.a * t.alpha * opacityOf(c) };
        if (fgRaw.a === 0) continue;
        const bgs = [];
        for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
          const x = l + (rr - l) * f;
          for (const y of [top - 2, bot + 2]) {
            const under = bgAt(c, x, y);
            if (!under || under === UNSEEN) continue;
            const p = canvasPixel(c, x, y);
            bgs.push(p.a > 0 ? over(p, under) : under);
          }
        }
        if (!bgs.length) continue;
        const judged = bgs.map((b) => {
          const fc = over(fgRaw, b);
          return { fg: fc, bg: b, r: ratio(fc, b) };
        }).sort((a, b) => a.r - b.r);
        const { fg, bg, r: rt } = judged[(judged.length - 1) >> 1];
        if (rt < minRatio) {
          hits.push({ id: c.id || '', sel: describe(c) + ' (canvas text)', text, fg: hex(fg), bg: hex(bg), ratio: Math.round(rt * 100) / 100, canvasText: true });
        }
      }
    }
  }
  return { hits, unjudged };
}
