// ABOUTME: Init script for the browser checks that makes canvas content checkable: records each 2D canvas's text draws
// ABOUTME: (string, box, font size, paint) as they stand now, and forces WebGL canvases to keep their pixels readable.
//
// Install it with context.addInitScript(canvasRecorderInitScript) before the
// page's own scripts run; a canvas whose context was created earlier is
// unknown to it. In the page it exposes window.__mvCanvas:
//   kind(canvas)  → '2d' | 'webgl' | 'webgl2' | 'bitmaprenderer' | 'webgpu' | 'offscreen' | null (no context yet)
//   texts(canvas) → [{ text, l, t, r, b, fontPx, paint, alpha, op }]
// Boxes and fontPx are in the canvas's bitmap pixels (the checks scale them to
// CSS px). The box is the font's em box vertically (like an SVG <text> box)
// and the ink extent horizontally, after the context's transform. paint is
// the fill (or stroke) colour string, or null for a gradient or pattern.
//
// "Now", not "ever": a draw that covers a record's whole box with
// clearRect, an opaque fillRect, putImageData or reset(), and any resize of
// the canvas, drops the records under it, so a widget that redraws every
// frame leaves only the current frame's text. A frame wiped another way (a
// path fill() as the background, a clip around the clear) keeps its records:
// stale text is then reported as if it were still drawn. Not seen: text drawn through
// fill() of a path, an image of text (a PNG, an SVG image), or an OffscreenCanvas
// handed to a worker. Text drawn on another canvas (an OffscreenCanvas label
// atlas included) and stamped with drawImage is seen where it lands.
//
// WebGL: a canvas created without preserveDrawingBuffer reads back blank once
// its frame is composited (in Firefox and Chromium alike), so the contrast
// check could not sample what it shows. The wrapper forces the flag on. It
// changes nothing on screen for a renderer that clears each frame (Three.js,
// Plotly and regl do); one that relies on the implicit clear would smear.

export function canvasRecorderInitScript() {
  if (window.__mvCanvas) return;
  const kinds = new WeakMap();
  const texts = new WeakMap();
  const proto = HTMLCanvasElement.prototype;

  const getContext = proto.getContext;
  proto.getContext = function getContextRecorded(type, attrs) {
    const webgl = /^(webgl2?|experimental-webgl)$/.test(type);
    const ctx = getContext.call(this, type, webgl ? { ...(attrs || {}), preserveDrawingBuffer: true } : attrs);
    if (ctx && !kinds.has(this)) kinds.set(this, type === 'experimental-webgl' ? 'webgl' : type);
    return ctx;
  };
  const transfer = proto.transferControlToOffscreen;
  if (transfer) {
    proto.transferControlToOffscreen = function transferRecorded() {
      kinds.set(this, 'offscreen');
      return transfer.call(this);
    };
  }
  // Setting width or height (even to the same value) clears the bitmap.
  const canvasProtos = [proto, window.OffscreenCanvas && OffscreenCanvas.prototype].filter(Boolean);
  for (const cp of canvasProtos) {
    for (const prop of ['width', 'height']) {
      const d = Object.getOwnPropertyDescriptor(cp, prop);
      if (d && d.set) Object.defineProperty(cp, prop, { ...d, set(v) { texts.delete(this); d.set.call(this, v); } });
    }
  }

  const listOf = (canvas) => {
    let l = texts.get(canvas);
    if (!l) texts.set(canvas, (l = []));
    return l;
  };
  function record(ctx, op, text, x, y, maxWidth) {
    const s = String(text);
    if (!s.trim()) return;
    const m = ctx.measureText(s);
    let left = m.actualBoundingBoxLeft, right = m.actualBoundingBoxRight;
    // maxWidth condenses the text horizontally to fit.
    if (maxWidth !== undefined && m.width > maxWidth && m.width > 0) {
      const k = Math.max(0, maxWidth) / m.width;
      left *= k; right *= k;
    }
    const up = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
    const down = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
    const tr = ctx.getTransform();
    const pts = [[x - left, y - up], [x + right, y - up], [x - left, y + down], [x + right, y + down]]
      .map(([px, py]) => [tr.a * px + tr.c * py + tr.e, tr.b * px + tr.d * py + tr.f]);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const size = parseFloat((ctx.font.match(/([\d.]+)px/) || [])[1]) || 10;
    const paint = op === 'fill' ? ctx.fillStyle : ctx.strokeStyle;
    listOf(ctx.canvas).push({
      text: s, l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys),
      fontPx: size * Math.sqrt(Math.abs(tr.a * tr.d - tr.b * tr.c)),
      paint: typeof paint === 'string' ? paint : null, alpha: ctx.globalAlpha, op,
    });
  }
  // Drop the records whose whole visible box lies inside the bitmap rectangle
  // [l, t, r, b]. Only the part on the bitmap counts: a label running off the
  // edge is gone once everything on the canvas under it is painted over.
  function cover(canvas, l, t, r, b) {
    const list = texts.get(canvas);
    if (!list) return;
    const W = canvas.width, H = canvas.height;
    texts.set(canvas, list.filter((e) => !(Math.max(e.l, 0) >= l && Math.min(e.r, W) <= r && Math.max(e.t, 0) >= t && Math.min(e.b, H) <= b)));
  }
  // A rectangle in user space, as bitmap pixels; null under a rotation or skew,
  // where its bounding box would overstate what was covered.
  function deviceRect(ctx, x, y, w, h) {
    const tr = ctx.getTransform();
    if (tr.b !== 0 || tr.c !== 0) return null;
    const xs = [tr.a * x + tr.e, tr.a * (x + w) + tr.e], ys = [tr.d * y + tr.f, tr.d * (y + h) + tr.f];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }

  // Text drawn on a canvas that is then stamped onto another with drawImage
  // (a label texture atlas, as Cytoscape keeps in OffscreenCanvases) lands
  // where the stamp puts it: the part of each record inside the source
  // rectangle is mapped to the destination.
  function stamp(ctx, src, a) {
    const list = texts.get(src);
    if (!list || !list.length) return;
    let sx = 0, sy = 0, sw = src.width, sh = src.height, dx, dy, dw = sw, dh = sh;
    if (a.length === 2) [dx, dy] = a;
    else if (a.length === 4) [dx, dy, dw, dh] = a;
    else if (a.length === 8) [sx, sy, sw, sh, dx, dy, dw, dh] = a;
    else return;
    if (!sw || !sh) return;
    const kx = dw / sw, ky = dh / sh;
    const tr = ctx.getTransform();
    const scale = Math.sqrt(Math.abs(kx * ky * (tr.a * tr.d - tr.b * tr.c)));
    for (const e of list) {
      const l = Math.max(e.l, sx), r = Math.min(e.r, sx + sw), t = Math.max(e.t, sy), b = Math.min(e.b, sy + sh);
      if (r <= l || b <= t) continue;
      const pts = [[l, t], [r, t], [l, b], [r, b]].map(([x, y]) => {
        const ux = dx + (x - sx) * kx, uy = dy + (y - sy) * ky;
        return [tr.a * ux + tr.c * uy + tr.e, tr.b * ux + tr.d * uy + tr.f];
      });
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      listOf(ctx.canvas).push({
        ...e, l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys),
        fontPx: e.fontPx * scale, alpha: e.alpha * ctx.globalAlpha,
      });
    }
  }

  const ctxProtos = [CanvasRenderingContext2D.prototype, window.OffscreenCanvasRenderingContext2D && OffscreenCanvasRenderingContext2D.prototype].filter(Boolean);
  for (const C of ctxProtos) wrapContext(C);

  function wrapContext(C) {
    const drawImage = C.drawImage;
    C.drawImage = function drawImageRecorded(src, ...a) {
      try { stamp(this, src, a); } catch { /* never break the page */ }
      return drawImage.apply(this, arguments);
    };
    const fillText = C.fillText, strokeText = C.strokeText;
    C.fillText = function fillTextRecorded(text, x, y, maxWidth) {
      try { record(this, 'fill', text, x, y, maxWidth); } catch { /* never break the page */ }
      return fillText.apply(this, arguments);
    };
    C.strokeText = function strokeTextRecorded(text, x, y, maxWidth) {
      try { record(this, 'stroke', text, x, y, maxWidth); } catch { /* never break the page */ }
      return strokeText.apply(this, arguments);
    };
    const clearRect = C.clearRect, fillRect = C.fillRect, putImageData = C.putImageData, reset = C.reset;
    C.clearRect = function clearRectRecorded(x, y, w, h) {
      const d = deviceRect(this, x, y, w, h);
      if (d) cover(this.canvas, ...d);
      return clearRect.apply(this, arguments);
    };
    C.fillRect = function fillRectRecorded(x, y, w, h) {
      // fillStyle reads back as #rrggbb when opaque, rgba(…) when not; a
      // gradient or pattern counts as opaque (a painted background).
      const opaque = this.globalAlpha === 1 && this.globalCompositeOperation === 'source-over'
        && (typeof this.fillStyle !== 'string' || this.fillStyle.startsWith('#'));
      const d = opaque && deviceRect(this, x, y, w, h);
      if (d) cover(this.canvas, ...d);
      return fillRect.apply(this, arguments);
    };
    C.putImageData = function putImageDataRecorded(img, dx, dy, sx, sy, sw, sh) {
      if (img && arguments.length === 3) cover(this.canvas, dx, dy, dx + img.width, dy + img.height);
      else if (img && arguments.length === 7) cover(this.canvas, dx + sx, dy + sy, dx + sx + sw, dy + sy + sh);
      return putImageData.apply(this, arguments);
    };
    if (reset) {
      C.reset = function resetRecorded() {
        texts.delete(this.canvas);
        return reset.apply(this, arguments);
      };
    }
  }

  window.__mvCanvas = {
    kind: (canvas) => kinds.get(canvas) || null,
    texts: (canvas) => (texts.get(canvas) || []).slice(),
  };
}
