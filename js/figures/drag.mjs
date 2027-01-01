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

/**
 * Lets the reader move a figure's one handle by pressing or dragging anywhere
 * on the plot, not only on the handle, which is a small target: `moveTo(px)`
 * gets the pointer's x within the host. Pressed on the handle itself
 * (`handleAt()` is its x), the drag keeps the offset, so a press alone does
 * not move it. `grab()` runs when a drag starts, for the keyboard focus.
 * Rapid pointermove events are coalesced to one update per animation frame;
 * pointerup flushes the final queued position synchronously, while
 * pointercancel, lostpointercapture, or a second finger cancels any pending
 * frame and leaves no active drag.
 * The host outlives its boards: call this once per widget.
 * @param {HTMLElement} host
 * @param {{ handleAt: () => number, moveTo: (px: number) => void, grab: () => void }} handle
 */
export function dragAcross(host, { handleAt, moveTo, grab }) {
  const ON_HANDLE = 12;
  /** @type {{ id: number, offset: number } | null} */
  let drag = null;
  const batch = createFrameBatcher(moveTo);
  const at = (/** @type {PointerEvent} */ e) => e.clientX - host.getBoundingClientRect().left;

  /** @param {boolean} flushFinal */
  const end = (flushFinal) => {
    const active = drag;
    drag = null;
    if (flushFinal) batch.flush();
    else batch.cancel();
    if (active) releaseCapture(host, active.id);
  };

  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) { end(false); return; } // a second finger: a pinch
    if (e.button !== 0 || e.shiftKey || e.ctrlKey) return;
    if (drag) end(false);
    const px = at(e), off = px - handleAt();
    drag = { id: e.pointerId, offset: Math.abs(off) <= ON_HANDLE ? off : 0 };
    try { host.setPointerCapture?.(e.pointerId); } catch { /* synthetic events */ }
    grab();
    moveTo(px - drag.offset);
  });
  host.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    if (e.buttons === 0) { end(true); return; } // released where no pointerup reached us
    batch.schedule(at(e) - drag.offset);
  });
  host.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return;
    end(true);
  });
  for (const abort of /** @type {const} */ (['pointercancel', 'lostpointercapture'])) {
    host.addEventListener(abort, (e) => {
      if (drag?.id !== e.pointerId) return;
      end(false);
    });
  }
  // The press's default action would take the focus off the handle again.
  host.addEventListener('mousedown', (e) => e.preventDefault());
}

/**
 * Lets the reader drag any of several points over the plane: `pick(px, reach)`
 * names the one to take at a pressed point, or null; `at(id)` is its place,
 * so a press that is off centre does not move it. A finger on a point, or
 * anywhere `inPlot(px)` says is inside a chart, holds the page still; the rest
 * of the host (tick numbers, captions, the gap between two charts) scrolls it,
 * as stacked charts can fill a phone's screen.
 * Rapid pointermove events are coalesced to one update per animation frame;
 * pointerup flushes the final queued position synchronously, while
 * pointercancel or lostpointercapture cancels any pending frame and leaves no
 * active drag.
 * The host outlives its boards: call this once per widget.
 * @template {string} Id
 * @param {HTMLElement} host
 * @param {{ pick: (px: Pt, reach: number) => Id | null, at: (id: Id) => Pt, inPlot: (px: Pt) => boolean, moveTo: (id: Id, px: Pt) => void, grab: (id: Id) => void }} points
 */
export function dragPoints(host, { pick, at, inPlot, moveTo, grab }) {
  /** @type {{ pointer: number, id: Id, off: Pt } | null} */
  let drag = null;
  const TOUCH_REACH = 26, MOUSE_REACH = 18;
  const batch = createFrameBatcher((/** @type {[Id, Pt]} */ [id, pt]) => moveTo(id, pt));
  const pos = (/** @type {{ clientX: number, clientY: number }} */ e) => {
    const r = host.getBoundingClientRect();
    return /** @type {Pt} */ ([e.clientX - r.left, e.clientY - r.top]);
  };

  /** @param {boolean} flushFinal */
  const end = (flushFinal) => {
    const active = drag;
    drag = null;
    if (flushFinal) batch.flush();
    else batch.cancel();
    if (active) releaseCapture(host, active.pointer);
  };

  host.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const p = pos(e.touches[0]);
    if (inPlot(p) || pick(p, TOUCH_REACH) !== null) e.preventDefault();
  }, { passive: false });
  host.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const p = pos(e), id = pick(p, e.pointerType === 'touch' ? TOUCH_REACH : MOUSE_REACH);
    if (id === null) return;
    if (drag) end(false);
    const q = at(id);
    drag = { pointer: e.pointerId, id, off: [p[0] - q[0], p[1] - q[1]] };
    try { host.setPointerCapture?.(e.pointerId); } catch { /* synthetic events */ }
    grab(id);
  });
  host.addEventListener('pointermove', (e) => {
    if (drag?.pointer !== e.pointerId) return;
    if (e.buttons === 0) { end(true); return; } // released where no pointerup reached us
    const p = pos(e);
    batch.schedule([drag.id, [p[0] - drag.off[0], p[1] - drag.off[1]]]);
  });
  host.addEventListener('pointerup', (e) => {
    if (drag?.pointer !== e.pointerId) return;
    end(true);
  });
  for (const abort of /** @type {const} */ (['pointercancel', 'lostpointercapture'])) {
    host.addEventListener(abort, (e) => {
      if (drag?.pointer !== e.pointerId) return;
      end(false);
    });
  }
  // The press's default action would take the focus off the point again.
  host.addEventListener('mousedown', (e) => e.preventDefault());
}
