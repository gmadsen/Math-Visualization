// ABOUTME: Frame-batched pointer drag primitives shared by interactive figures (dragAcross and dragPoints), preserving
// ABOUTME: the final pointer position on release and clearing active drags on pointercancel or lostpointercapture.
// @ts-check

/** @typedef {import('./layout.mjs').Pt} Pt */

/**
 * Coalesces rapid updates to at most one commit per animation frame while
 * guaranteeing the latest queued value is preserved on flush() and discarded
 * cleanly on cancel(). Uses an explicit pending flag so falsy values (e.g. 0)
 * are never dropped.
 * @template T
 * @param {(value: T) => void} commit
 */
export function createFrameBatcher(commit) {
  /** @type {number | null} */
  let raf = null;
  let hasPending = false;
  /** @type {T | undefined} */
  let pending;

  const scheduleFrame = () => {
    if (typeof requestAnimationFrame !== 'function') {
      flush();
      return;
    }
    raf = requestAnimationFrame(() => {
      raf = null;
      if (!hasPending) return;
      const value = /** @type {T} */ (pending);
      hasPending = false;
      pending = undefined;
      commit(value);
    });
  };

  /** @param {T} value */
  function schedule(value) {
    pending = value;
    hasPending = true;
    if (raf === null) scheduleFrame();
  }

  function flush() {
    if (raf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(raf);
    }
    raf = null;
    if (!hasPending) return;
    const value = /** @type {T} */ (pending);
    hasPending = false;
    pending = undefined;
    commit(value);
  }

  function cancel() {
    if (raf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(raf);
    }
    raf = null;
    hasPending = false;
    pending = undefined;
  }

  return { schedule, flush, cancel, isPending: () => hasPending || raf !== null };
}

/** @param {HTMLElement} host @param {number} pointerId */
function releaseCapture(host, pointerId) {
  try {
    if (typeof host.hasPointerCapture === 'function' && host.hasPointerCapture(pointerId)) {
      host.releasePointerCapture(pointerId);
    }
  } catch { /* ignore detached or synthetic pointers */ }
}

/** @param {HTMLElement} host */
function dragWindow(host) {
  return host.ownerDocument?.defaultView || null;
}

/**
 * Lets the reader move a figure's one handle by pressing or dragging anywhere
 * on the plot, not only on the handle, which is a small target: `moveTo(px)`
 * gets the pointer's x within the host. Pressed on the handle itself
 * (`handleAt()` is its x), the drag keeps the offset, so a press alone does
 * not move it. `grab()` runs when a drag starts, for the keyboard focus.
 * Rapid pointermove events are coalesced to one update per animation frame;
 * pointerup flushes the final queued position synchronously, while
 * pointercancel or a second finger cancels any pending frame and leaves no
 * active drag. Active drags listen on window and prevent touchmove scrolling
 * so iPadOS Safari cannot abort a touch drag after an initial nudge via
 * scroll takeover, transient capture loss, or touch pointermove buttons === 0.
 * The host outlives its boards: call this once per widget.
 * @param {HTMLElement} host
 * @param {{ handleAt: () => number, moveTo: (px: number) => void, grab: () => void }} handle
 */
export function dragAcross(host, { handleAt, moveTo, grab }) {
  const ON_HANDLE = 12;
  /** @type {{ id: number, offset: number, pointerType: string } | null} */
  let drag = null;
  const batch = createFrameBatcher(moveTo);
  const win = dragWindow(host);
  const moveTarget = win || host;
  const at = (/** @type {PointerEvent} */ e) => e.clientX - host.getBoundingClientRect().left;

  const onMove = (/** @type {Event} */ raw) => {
    const e = /** @type {PointerEvent} */ (raw);
    if (drag?.id !== e.pointerId) return;
    // Only mice reliably report buttons === 0 when released outside the window;
    // WebKit / iPadOS Safari can emit buttons === 0 on active touch/pen moves.
    if (e.pointerType === 'mouse' && e.buttons === 0) { end(true); return; }
    batch.schedule(at(e) - drag.offset);
  };
  const onUp = (/** @type {Event} */ raw) => {
    const e = /** @type {PointerEvent} */ (raw);
    if (drag?.id !== e.pointerId) return;
    end(true);
  };
  const onCancel = (/** @type {Event} */ raw) => {
    const e = /** @type {PointerEvent} */ (raw);
    if (drag?.id !== e.pointerId) return;
    end(false);
  };
  const onTouchMove = (/** @type {Event} */ raw) => {
    const e = /** @type {TouchEvent} */ (raw);
    if (drag && e.touches?.length === 1 && e.cancelable !== false) e.preventDefault();
  };

  /** @param {boolean} flushFinal */
  const end = (flushFinal) => {
    const active = drag;
    drag = null;
    if (host.dataset) delete host.dataset.dragging;
    if (win) {
      win.removeEventListener('pointermove', onMove);
      win.removeEventListener('pointerup', onUp);
      win.removeEventListener('pointercancel', onCancel);
      win.removeEventListener('touchmove', onTouchMove);
    }
    if (flushFinal) batch.flush();
    else batch.cancel();
    if (active) releaseCapture(host, active.id);
  };

  host.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1 && e.cancelable !== false) e.preventDefault();
  }, { passive: false });
  host.addEventListener('touchmove', onTouchMove, { passive: false });
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) { end(false); return; } // a second finger: a pinch
    if (e.button !== 0 || e.shiftKey || e.ctrlKey) return;
    if (drag) end(false);
    e.preventDefault();
    const px = at(e), off = px - handleAt();
    drag = { id: e.pointerId, offset: Math.abs(off) <= ON_HANDLE ? off : 0, pointerType: e.pointerType || 'mouse' };
    if (host.dataset) host.dataset.dragging = '1';
    if (win) {
      win.addEventListener('pointermove', onMove);
      win.addEventListener('pointerup', onUp);
      win.addEventListener('pointercancel', onCancel);
      win.addEventListener('touchmove', onTouchMove, { passive: false });
    }
    try { host.setPointerCapture?.(e.pointerId); } catch { /* synthetic events */ }
    grab();
    moveTo(px - drag.offset);
  });
  if (!win) {
    moveTarget.addEventListener('pointermove', onMove);
    moveTarget.addEventListener('pointerup', onUp);
    moveTarget.addEventListener('pointercancel', onCancel);
  }
  host.addEventListener('lostpointercapture', (e) => {
    if (drag?.id !== e.pointerId) return;
    // On iPadOS Safari, focus shifts or SVG updates can drop element capture on
    // touch/pen pointers while the finger is still down; window listeners keep
    // tracking until pointerup/pointercancel.
    if (win && (drag.pointerType === 'touch' || drag.pointerType === 'pen')) return;
    end(false);
  });
  // The press's default action would take the focus off the handle again.
  host.addEventListener('mousedown', (e) => e.preventDefault());
}

/**
 * Lets the reader drag any of several points over the plane: `pick(px, reach)`
 * names the one to take at a pressed point, or null; `at(id)` is its place,
 * so a press that is off centre does not move it. A finger on a point, or
 * anywhere `inPlot(px)` says is inside a chart, holds the page still; on narrow
 * phones the rest of the host (tick numbers, captions, gaps between stacked
 * charts) scrolls it.
 * Rapid pointermove events are coalesced to one update per animation frame;
 * pointerup flushes the final queued position synchronously, while
 * pointercancel or a second finger cancels any pending frame and leaves no
 * active drag. Active drags listen on window and prevent touchmove scrolling
 * so iPadOS Safari cannot abort a touch drag after an initial nudge.
 * The host outlives its boards: call this once per widget.
 * @template {string} Id
 * @param {HTMLElement} host
 * @param {{ pick: (px: Pt, reach: number) => Id | null, at: (id: Id) => Pt, inPlot: (px: Pt) => boolean, moveTo: (id: Id, px: Pt) => void, grab: (id: Id) => void }} points
 */
export function dragPoints(host, { pick, at, inPlot, moveTo, grab }) {
  /** @type {{ pointer: number, id: Id, off: Pt, pointerType: string } | null} */
  let drag = null;
  const TOUCH_REACH = 34, MOUSE_REACH = 18;
  const batch = createFrameBatcher((/** @type {[Id, Pt]} */ [id, pt]) => moveTo(id, pt));
  const win = dragWindow(host);
  const moveTarget = win || host;
  const pos = (/** @type {{ clientX: number, clientY: number }} */ e) => {
    const r = host.getBoundingClientRect();
    return /** @type {Pt} */ ([e.clientX - r.left, e.clientY - r.top]);
  };

  const onMove = (/** @type {Event} */ raw) => {
    const e = /** @type {PointerEvent} */ (raw);
    if (drag?.pointer !== e.pointerId) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) { end(true); return; }
    const p = pos(e);
    batch.schedule([drag.id, [p[0] - drag.off[0], p[1] - drag.off[1]]]);
  };
  const onUp = (/** @type {Event} */ raw) => {
    const e = /** @type {PointerEvent} */ (raw);
    if (drag?.pointer !== e.pointerId) return;
    end(true);
  };
  const onCancel = (/** @type {Event} */ raw) => {
    const e = /** @type {PointerEvent} */ (raw);
    if (drag?.pointer !== e.pointerId) return;
    end(false);
  };
  const onTouchMove = (/** @type {Event} */ raw) => {
    const e = /** @type {TouchEvent} */ (raw);
    if (drag && e.touches?.length === 1 && e.cancelable !== false) e.preventDefault();
  };

  /** @param {boolean} flushFinal */
  const end = (flushFinal) => {
    const active = drag;
    drag = null;
    if (host.dataset) delete host.dataset.dragging;
    if (win) {
      win.removeEventListener('pointermove', onMove);
      win.removeEventListener('pointerup', onUp);
      win.removeEventListener('pointercancel', onCancel);
      win.removeEventListener('touchmove', onTouchMove);
    }
    if (flushFinal) batch.flush();
    else batch.cancel();
    if (active) releaseCapture(host, active.pointer);
  };

  host.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const p = pos(e.touches[0]);
    if (inPlot(p) || pick(p, TOUCH_REACH) !== null) {
      if (e.cancelable !== false) e.preventDefault();
    }
  }, { passive: false });
  host.addEventListener('touchmove', onTouchMove, { passive: false });
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) { if (drag) end(false); return; }
    if (e.button !== 0) return;
    const p = pos(e), id = pick(p, e.pointerType === 'touch' ? TOUCH_REACH : MOUSE_REACH);
    if (id === null) return;
    if (drag) end(false);
    e.preventDefault();
    const q = at(id);
    drag = { pointer: e.pointerId, id, off: [p[0] - q[0], p[1] - q[1]], pointerType: e.pointerType || 'mouse' };
    if (host.dataset) host.dataset.dragging = '1';
    if (win) {
      win.addEventListener('pointermove', onMove);
      win.addEventListener('pointerup', onUp);
      win.addEventListener('pointercancel', onCancel);
      win.addEventListener('touchmove', onTouchMove, { passive: false });
    }
    try { host.setPointerCapture?.(e.pointerId); } catch { /* synthetic events */ }
    grab(id);
  });
  if (!win) {
    moveTarget.addEventListener('pointermove', onMove);
    moveTarget.addEventListener('pointerup', onUp);
    moveTarget.addEventListener('pointercancel', onCancel);
  }
  host.addEventListener('lostpointercapture', (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (win && (drag.pointerType === 'touch' || drag.pointerType === 'pen')) return;
    end(false);
  });
  // The press's default action would take the focus off the point again.
  host.addEventListener('mousedown', (e) => e.preventDefault());
}
