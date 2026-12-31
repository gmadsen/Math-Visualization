// ABOUTME: Narrow screens only: gives a widget figure whose labels would render under 11 px (W6) a legible
// ABOUTME: minimum width; it, a table or an inline formula too wide for the page scrolls sideways in its own box.
//
// A widget figure is an SVG drawn in a fixed viewBox (typically 600–800 units
// wide, labels 10–12 units) that CSS scales to the widget's width; on a
// 390 px phone that is ~300 px, so its labels render at 4–6 px. Below
// NARROW_QUERY each figure's smallest label is measured as drawn and, if it is
// under MIN_LABEL_PX, the figure is wrapped and widened:
//
//   <div class="fig-fit">                         edge fades say "it continues"
//     <div class="fig-fit-scroll">                scroll container; focusable while it
//                                                 overflows, so arrow keys scroll it
//       <svg style="min-width:…">
//     <div class="fig-fit-rail">                  where the view is; press or drag to pan
//       <div class="fig-fit-track"><div class="fig-fit-thumb">
//       <button class="fig-fit-toggle">           whole figure ⇄ legible size
//
// Labels themselves are never enlarged: tried, and a larger label overruns
// the box or mark it was fitted to. A plain figure (touch-action auto) pans
// with a sideways swipe while a vertical one scrolls the page. A figure you
// drag or rotate declares touch-action:none (dragSurface(), the drag engines,
// make3DDraggable), so the browser hands it the gesture; it opens in the
// whole-figure view, and once zoomed in the reader pans from the rail. A
// figure with tappable parts also opens whole, and so does one marked
// data-fit="whole". Above NARROW_QUERY nothing is touched,
// so desktop rendering is exactly what the page draws.
(() => {
  const NARROW_QUERY = matchMedia('(max-width: 700px)');
  const MIN_LABEL_PX = 11;
  // Narrower than this is an icon or a chip, not a figure.
  const MIN_FIGURE_PX = 120;
  // A label far too small for its figure would need a huge scroll to reach
  // 11 px; widen at most this much and accept a smaller label.
  const MAX_STRETCH = 3;

  // Smallest label as drawn, in px. Text in a foreignObject scales with the
  // figure too, so it counts.
  function smallestLabel(svg) {
    let min = Infinity;
    for (const t of svg.querySelectorAll('text, foreignObject *')) {
      if (t.tagName !== 'text' && ![...t.childNodes].some((c) => c.nodeType === 3 && c.data.trim())) continue;
      // Not opacityProperty: the page's KaTeX fade-in (html.katex-pending)
      // holds <main> at opacity 0 through the first measurement.
      if (!t.textContent.trim() || !t.checkVisibility({ visibilityProperty: true })) continue;
      const m = (t.tagName === 'text' ? t : t.closest('foreignObject')).getScreenCTM();
      if (!m) continue;
      const px = parseFloat(getComputedStyle(t).fontSize) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      if (px > 0 && px < min) min = px;
    }
    return min === Infinity ? null : min;
  }

  function wrap(el) {
    const outer = document.createElement('div');
    outer.className = 'fig-fit';
    const scroller = document.createElement('div');
    scroller.className = 'fig-fit-scroll';
    scroller.setAttribute('role', 'group');
    scroller.setAttribute('aria-label', 'Wider than the screen: scroll sideways to see all of it');
    const rail = document.createElement('div');
    rail.className = 'fig-fit-rail';
    const track = document.createElement('div');
    track.className = 'fig-fit-track';
    track.setAttribute('aria-hidden', 'true');
    const thumb = document.createElement('div');
    thumb.className = 'fig-fit-thumb';
    track.appendChild(thumb);
    rail.appendChild(track);
    el.before(outer);
    scroller.appendChild(el);
    outer.append(scroller, rail);

    const sync = () => {
      const { scrollLeft: x, scrollWidth: sw, clientWidth: cw } = scroller;
      const over = NARROW_QUERY.matches && sw > cw + 1;
      outer.classList.toggle('fig-fit-active', over || (NARROW_QUERY.matches && outer.classList.contains('fig-fit-whole')));
      outer.classList.toggle('fig-fit-over', over);
      scroller.tabIndex = over ? 0 : -1;
      thumb.style.left = `${(100 * x) / sw}%`;
      thumb.style.width = `${(100 * cw) / sw}%`;
      outer.classList.toggle('fig-fit-more-left', over && x > 1);
      outer.classList.toggle('fig-fit-more-right', over && x + cw < sw - 1);
    };
    scroller.addEventListener('scroll', sync, { passive: true });
    // Press anywhere on the track to centre the view there, then drag.
    const panTo = (clientX) => {
      const r = track.getBoundingClientRect();
      scroller.scrollLeft = ((clientX - r.left) / r.width) * scroller.scrollWidth - scroller.clientWidth / 2;
    };
    track.addEventListener('pointerdown', (e) => {
      track.setPointerCapture(e.pointerId);
      panTo(e.clientX);
      e.preventDefault();
    });
    track.addEventListener('pointermove', (e) => { if (track.hasPointerCapture(e.pointerId)) panTo(e.clientX); });
    outer.figFitSync = sync;
    return outer;
  }

  // The whole-figure view is today's fitted drawing; the reader can switch
  // to it for the overview and back to the legible size.
  function addToggle(outer, svg) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fig-fit-toggle';
    const label = () => {
      const whole = outer.classList.contains('fig-fit-whole');
      btn.textContent = whole ? 'Zoom in' : 'Whole figure';
      btn.setAttribute('aria-label', whole ? 'Zoom the figure in to a readable size' : 'Shrink the figure to fit the screen');
    };
    btn.addEventListener('click', () => {
      outer.classList.toggle('fig-fit-whole');
      label();
      fit(svg);
    });
    label();
    outer.querySelector('.fig-fit-rail').appendChild(btn);
  }

  // A figure with a fixed height (height="300", no height:auto) keeps it as
  // the column narrows: the drawing is letterboxed into empty bands above and
  // below, and as it widens it would be letterboxed back to the same scale.
  // So on a narrow screen every figure takes its height from its aspect ratio.
  function setMinWidth(svg, px) {
    if (!('figFitHeight' in svg)) svg.figFitHeight = svg.style.height;
    svg.style.minWidth = px ? `${px}px` : '';
    svg.style.height = 'auto';
  }
  function restore(svg) {
    if (!('figFitHeight' in svg)) return;
    svg.style.minWidth = '';
    svg.style.height = svg.figFitHeight;
  }

  function boxOf(el) {
    return el.parentElement.classList.contains('fig-fit-scroll') ? el.parentElement.parentElement : null;
  }

  function takesDrag(svg) {
    if (svg.style.touchAction === 'none') return true;
    for (const el of svg.querySelectorAll('[style]')) if (el.style.touchAction === 'none') return true;
    return false;
  }

  function fit(svg) {
    let box = boxOf(svg);
    const x = box ? box.firstElementChild.scrollLeft : 0;
    setMinWidth(svg, 0);
    const fitWidth = svg.getBoundingClientRect().width;
    let label = fitWidth >= MIN_FIGURE_PX ? smallestLabel(svg) : null;
    if (label && label < MIN_LABEL_PX) {
      if (!box) {
        box = wrap(svg);
        // A figure the reader drags or rotates opens whole: its object is the
        // point, a zoomed-in half of it is not, and a swipe on it is taken by
        // the drag, so it could only be panned with the rail. So does a figure
        // whose parts the reader taps (a button or checkbox role): a two-tap
        // edit needs both ends on screen. A figure run by controls outside it
        // (Play, a slider) says so itself, with data-fit="whole", when what
        // changes spans its width.
        if (svg.dataset.fit === 'whole' || takesDrag(svg) || svg.querySelector('[role="button"],[role="checkbox"]')) box.classList.add('fig-fit-whole');
        addToggle(box, svg);
      }
      // Labels grow with the figure's width, unless its aspect ratio or a
      // nested transform says otherwise: further passes correct for that.
      // The 0.1 px headroom absorbs rounding to whole px.
      let width = fitWidth;
      for (let pass = 0; pass < 3 && label < MIN_LABEL_PX && width < fitWidth * MAX_STRETCH && !box.classList.contains('fig-fit-whole'); pass++) {
        width = Math.min(Math.ceil((width * (MIN_LABEL_PX + 0.1)) / label), Math.floor(fitWidth * MAX_STRETCH));
        setMinWidth(svg, width);
        label = smallestLabel(svg);
      }
    }
    if (!box) return;
    box.firstElementChild.scrollLeft = x;
    box.figFitSync();
  }

  // A table wider than its column (a character table, a Legendre-symbol grid)
  // keeps its size and scrolls in the same box instead of widening the page.
  function fitTable(table) {
    let box = boxOf(table);
    if (!box) {
      if (table.getBoundingClientRect().width <= table.parentElement.clientWidth + 1) return;
      box = wrap(table);
    }
    box.figFitSync();
  }

  // An inline formula wider than the screen cannot sit in its line, and
  // KaTeX only breaks between top-level relations and operators. Marked
  // .katex-wide, css/topic.css gives it a line of its own that scrolls.
  // (Display maths already scrolls in its own box.) Reads, then writes, so
  // one pass costs one layout.
  function fitMaths(root) {
    const right = document.documentElement.clientWidth;
    const wide = [...root.querySelectorAll('.katex:not(.katex-wide)')].filter((k) =>
      !k.closest('.katex-display, svg, .ks-wrap, .fig-fit-scroll, table') && k.getBoundingClientRect().right > right + 0.5);
    for (const k of wide) k.classList.add('katex-wide');
  }

  function figures(root) {
    return [...root.querySelectorAll('svg')].filter((s) =>
      !s.parentElement.closest('svg') && !s.closest('.katex, button, label, select, .ks-button, .quiz') && s.viewBox && s.viewBox.baseVal && s.viewBox.baseVal.width > 0);
  }

  function fitWithin(root) {
    if (!NARROW_QUERY.matches) {
      // Back to a wide screen (a phone turned, a window widened): undo.
      for (const w of document.querySelectorAll('.widget')) for (const svg of figures(w)) restore(svg);
      for (const box of document.querySelectorAll('.fig-fit')) box.figFitSync();
      for (const k of document.querySelectorAll('.katex-wide')) k.classList.remove('katex-wide');
      return;
    }
    for (const w of root.matches('.widget') ? [root] : root.querySelectorAll('.widget')) for (const svg of figures(w)) fit(svg);
    for (const t of root.querySelectorAll('table')) if (!t.parentElement.closest('table, .quiz')) fitTable(t);
    fitMaths(root);
  }

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fitWithin(document.querySelector('main') || document.body); });
  };
  // A widget redraws on input; its labels can change, so re-measure it.
  const refitWidget = (e) => {
    if (!NARROW_QUERY.matches || !(e.target instanceof Element) || e.target.closest('.fig-fit-rail')) return;
    const w = e.target.closest('.widget');
    if (w) requestAnimationFrame(() => fitWithin(w));
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queue);
  else queue();
  addEventListener('load', queue);
  if (document.fonts) document.fonts.ready.then(queue);
  addEventListener('resize', queue);
  document.addEventListener('mvdisplay:change', queue);
  for (const type of ['input', 'change', 'click']) document.addEventListener(type, refitWidget, true);
})();
