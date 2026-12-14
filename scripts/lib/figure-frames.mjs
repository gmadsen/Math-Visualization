// ABOUTME: Init script for the W6 cut-off check: collects frame records for a figure's SVG elements, HTML labels positioned
// ABOUTME: over it and text drawn on its 2D canvases, and lists the canvases whose content cannot be judged.
//
// Install with context.addInitScript(figureFramesInitScript), after
// canvasRecorderInitScript (lib/canvas-recorder.mjs) so canvas text is seen.
// In the page, window.__mvFigureFrames(root) returns { recs, unjudged } for
// the figures inside root (or root itself if it is an <svg> or <canvas>):
//   recs: one record per element whose box pokes more than 1 px past its
//     figure's frame, in the shape frameOverflow (lib/widget-design-rules.mjs)
//     judges; boxes are px relative to the frame's top-left corner.
//   unjudged: [{ id, kind, w, h }] for each canvas whose drawing no check can
//     read: 'webgl' / 'webgl2' (text in a WebGL scene is pixels), 'no recorder'
//     (the recorder was not installed, so 2D text draws were not seen),
//     'offscreen', 'bitmaprenderer', 'webgpu'.
// Shared by scripts/audit-widget-design.mjs and lab/drawing-libraries/src/measure.mjs.
//
// What counts as an HTML label over a figure: a visible element with text of
// its own (a KaTeX formula once, at its .katex root), not inside an <svg>,
// that is taken out of flow (it or an ancestor below the container is
// position: absolute or fixed) inside the nearest container that also holds
// a figure. It is judged against the figure its box overlaps most; one that
// overlaps none is judged against the container's figure only when the
// container is that figure's own wrapper (at most 1.25 × its area), so a
// tooltip elsewhere in a widget is not taken for a label. JSXGraph labels and
// Three.js CSS2DRenderer labels are such elements.

export function figureFramesInitScript() {
  const FORM_SEL = 'button, [role=button], input, select, textarea';
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TITLE', 'TEXTAREA', 'OPTION', 'SELECT', 'TEMPLATE', 'CODE', 'PRE']);
  const noPaint = (p) => !p || p === 'none' || p === 'transparent' || /^rgba\(.*,\s*0\)$/.test(p);
  const r1 = (x) => Math.round(x * 2) / 2;
  const visible = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  function figuresIn(root) {
    const all = [...root.querySelectorAll('svg, canvas')];
    if (root.matches('svg, canvas')) all.unshift(root);
    return all.filter((f) => !f.closest(FORM_SEL) && !(f.parentElement && f.parentElement.closest('svg')) && visible(f))
      .filter((f) => { const r = f.getBoundingClientRect(); return r.width >= 60 && r.height >= 40; });
  }

  // The frame: the figure's content box, where the browser clips its drawing.
  function frameOf(f) {
    const fr = f.getBoundingClientRect();
    const fs = getComputedStyle(f);
    const px = (k) => parseFloat(fs[k]) || 0;
    const x0 = fr.left + px('borderLeftWidth') + px('paddingLeft');
    const y0 = fr.top + px('borderTopWidth') + px('paddingTop');
    const W = fr.right - px('borderRightWidth') - px('paddingRight') - x0;
    const H = fr.bottom - px('borderBottomWidth') - px('paddingBottom') - y0;
    return { x0, y0, W, H };
  }
  const outside = (box, W, H) => !(box.l >= -1 && box.t >= -1 && box.r <= W + 1 && box.b <= H + 1);

  function svgRecords(f, out) {
    const { x0, y0, W, H } = frameOf(f);
    for (const el of f.querySelectorAll('text, circle, ellipse, rect, polygon, path, line, polyline, image, use')) {
      if (out.length >= 300) break;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const box = { l: r1(r.left - x0), t: r1(r.top - y0), r: r1(r.right - x0), b: r1(r.bottom - y0) };
      if (!outside(box, W, H)) continue;
      let clipped = false;
      for (let e = el; e && e !== f; e = e.parentElement) {
        const es = getComputedStyle(e);
        if ((e !== el && e.tagName === 'svg' && es.overflow !== 'visible') || es.clipPath !== 'none' || e.hasAttribute('mask') || (es.maskImage && es.maskImage !== 'none')) { clipped = true; break; }
      }
      const s = getComputedStyle(el);
      const tag = el.tagName;
      const painted = tag === 'image' || tag === 'use'
        || (!noPaint(s.fill) && +s.fillOpacity > 0) || (!noPaint(s.stroke) && +s.strokeOpacity > 0 && parseFloat(s.strokeWidth) > 0);
      out.push({
        tag, text: tag === 'text' ? el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) : '',
        box, frame: { w: r1(W), h: r1(H) },
        visible: el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
        painted, clipped, inDefs: !!el.closest('defs, clipPath, mask, marker, pattern, symbol'),
      });
    }
  }

  // Text the recorder saw drawn on a 2D canvas, scaled from bitmap px to the
  // canvas's CSS content box. The canvas clips at its bitmap, so a record
  // past the frame is cut, never spilt.
  function canvasRecords(f, out) {
    const rec = window.__mvCanvas;
    if (!rec || rec.kind(f) !== '2d' || !f.width || !f.height) return;
    const { W, H } = frameOf(f);
    const sx = W / f.width, sy = H / f.height;
    for (const t of rec.texts(f)) {
      if (out.length >= 300) break;
      const box = { l: r1(t.l * sx), t: r1(t.t * sy), r: r1(t.r * sx), b: r1(t.b * sy) };
      if (!outside(box, W, H)) continue;
      out.push({
        tag: 'canvas-text', text: t.text.replace(/\s+/g, ' ').trim().slice(0, 40), box, frame: { w: r1(W), h: r1(H) },
        visible: true, painted: t.alpha > 0 && (t.paint === null || !noPaint(t.paint)), clipped: false, inDefs: false,
      });
    }
  }

  function canvasVerdict(f) {
    const rec = window.__mvCanvas;
    if (!rec) return 'no recorder';
    const k = rec.kind(f);
    if (k === null || k === '2d') return null; // never drawn on, or text recorded
    return k;
  }

  const area = (r) => Math.max(0, r.width) * Math.max(0, r.height);
  const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

  function htmlRecords(root, figs, out) {
    if (!figs.length) return;
    for (const el of root.querySelectorAll('*')) {
      if (out.length >= 300) break;
      if (el.namespaceURI === 'http://www.w3.org/2000/svg' || el.closest('svg')) continue;
      if (SKIP_TAGS.has(el.tagName) || el.closest('.katex-mathml')) continue;
      const isKatex = el.classList.contains('katex');
      if (el.closest('.katex') && !isKatex) continue;
      if (!isKatex && ![...el.childNodes].some((c) => c.nodeType === 3 && c.data.trim())) continue;
      if (!visible(el)) continue;
      const own = getComputedStyle(el);
      let positioned = /absolute|fixed/.test(own.position);
      // Unlike an SVG clip-path (often a plot area inside the figure), a clip
      // on an HTML label or its containers is how a library cuts it at the
      // frame: JSXGraph gives each label a clip-path that is the board. So a
      // clip means "cut", and only a label nothing clips "spills".
      let spills = own.clipPath === 'none';
      let holder = null;
      for (let c = el.parentElement; c && c !== root.parentElement; c = c.parentElement) {
        const cs = getComputedStyle(c);
        if (cs.overflow !== 'visible' || cs.clipPath !== 'none') spills = false;
        if (figs.some((f) => c.contains(f) && !f.contains(el))) { holder = c; break; }
        if (/absolute|fixed/.test(cs.position)) positioned = true;
      }
      if (!holder || !positioned) continue;
      const inHolder = figs.filter((f) => holder.contains(f) && !f.contains(el));
      const range = document.createRange();
      range.selectNodeContents(el);
      const tr = isKatex ? el.getBoundingClientRect() : range.getBoundingClientRect();
      if (!tr.width && !tr.height) continue;
      let fig = null, best = 0;
      for (const f of inHolder) {
        const o = overlap(tr, f.getBoundingClientRect());
        if (o > best) { best = o; fig = f; }
      }
      if (!fig) {
        const big = inHolder.sort((a, b) => area(b.getBoundingClientRect()) - area(a.getBoundingClientRect()))[0];
        if (area(holder.getBoundingClientRect()) > 1.25 * area(big.getBoundingClientRect())) continue;
        fig = big;
      }
      const { x0, y0, W, H } = frameOf(fig);
      const box = { l: r1(tr.left - x0), t: r1(tr.top - y0), r: r1(tr.right - x0), b: r1(tr.bottom - y0) };
      if (!outside(box, W, H)) continue;
      const rec = {
        tag: 'html-text', text: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), box, frame: { w: r1(W), h: r1(H) },
        visible: true, painted: !noPaint(own.color), clipped: false, inDefs: false,
      };
      if (spills) rec.spills = true;
      out.push(rec);
    }
  }

  window.__mvFigureFrames = function figureFrames(root) {
    const recs = [];
    const unjudged = [];
    const figs = figuresIn(root);
    for (const f of figs) {
      if (f.localName === 'svg') svgRecords(f, recs);
      else {
        canvasRecords(f, recs);
        const why = canvasVerdict(f);
        if (why) {
          const r = f.getBoundingClientRect();
          unjudged.push({ id: f.id || '', kind: why, w: Math.round(r.width), h: Math.round(r.height) });
        }
      }
    }
    htmlRecords(root, figs, recs);
    return { recs, unjudged };
  };
}
