#!/usr/bin/env node
// ABOUTME: Browser audit of every topic-page widget against the checkable widget rules in docs/design-principles.md
// ABOUTME: (W1 hint, W4 readout, W5 untypeset maths, W6 label size, W7 dead controls, W9 gesture, W11 names, W12 capitals).
//
// Advisory: exits 0 unless it crashes. Not in the rebuild chain (it needs
// Chromium, like test-browser-smoke.mjs). For each `.widget` on each topic
// page, in headless Chromium at 1280×900, dark theme, Math.random seeded, it
// records facts at load, exercises every control it can identify, records
// again, then re-measures label sizes at a 390 px viewport. The facts go to
// a JSON file; scripts/lib/widget-design-rules.mjs turns them into rule
// failures, so a threshold or allowlist change can be re-scored from the JSON
// (--report-from) without re-running the browser.
//
// Usage:
//   node scripts/audit-widget-design.mjs                       whole corpus
//   node scripts/audit-widget-design.mjs --only a,b            these topic pages
//   node scripts/audit-widget-design.mjs --shard 1/3 --json /tmp/s1.json
//   node scripts/audit-widget-design.mjs --report-from /tmp/s1.json,/tmp/s2.json,/tmp/s3.json
//   options: --root <built-site-dir>  --json <path>  --concurrency <n> (default 4)
//
// Outputs: audits/widget-design.md (report) and audits/widget-design.json
// (facts; --json overrides the path). Both are gitignored derived files.
//
// What a check can and cannot see is written into the report's "How far to
// trust this" section (TRUST below); keep the two in step.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { blockExternalRequests } from './lib/block-external.mjs';
import { RANDOM_SEED, seedRandomInitScript } from './lib/seeded-random.mjs';
import { servedPages, startStaticServer } from './lib/static-server.mjs';
import { canvasRecorderInitScript } from './lib/canvas-recorder.mjs';
import { figureFramesInitScript } from './lib/figure-frames.mjs';
import { contentInstancesBySlug } from './lib/widget-instances.mjs';
import { loadContentModel } from './lib/content-model.mjs';
import {
  ACRONYM_ALLOWLIST, RULES, THRESHOLDS, countWords, emptyAtLoad, frameCuts, hintCue, rawMathHits, readoutStats, shoutedWords, widgetFailures,
} from './lib/widget-design-rules.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VIEWPORT = { width: 1280, height: 900 };
const NARROW = { width: 390, height: 844 };
const NAV_TIMEOUT_MS = 45000;
const PAGE_TIMEOUT_MS = 240000;
// Per-widget interaction budget: controls past it are left 'unknown'.
const WIDGET_BUDGET_MS = 12000;
// Hard limit on one widget's whole audit, after which the page is abandoned.
const WIDGET_TIMEOUT_MS = 60000;
const MAX_CONTROLS = 14;
const SETTLE_MS = 60;
const STABILITY_MS = 250;

function parseArgs(argv) {
  const out = { root: repoRoot, only: null, json: join(repoRoot, 'audits/widget-design.json'), shard: null, concurrency: 4, reportFrom: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root') out.root = resolve(argv[++i]);
    else if (a === '--only') out.only = argv[++i].split(',').map((s) => s.trim().replace(/\.html$/, ''));
    else if (a === '--json') out.json = resolve(argv[++i]);
    else if (a === '--concurrency') out.concurrency = Math.max(1, Number(argv[++i]) || 4);
    else if (a === '--shard') {
      const m = /^(\d+)\/(\d+)$/.exec(argv[++i] || '');
      if (!m || +m[1] < 1 || +m[1] > +m[2]) { console.error('--shard expects i/n with 1 ≤ i ≤ n'); process.exit(2); }
      out.shard = { i: +m[1], n: +m[2] };
    } else if (a === '--report-from') out.reportFrom = argv[++i].split(',').map((s) => resolve(s.trim()));
    else if (a === '--help' || a === '-h') {
      console.log('usage: node scripts/audit-widget-design.mjs [--only a,b] [--shard i/n] [--root dir] [--json path] [--concurrency n] | --report-from a.json,b.json');
      process.exit(0);
    } else { console.error(`unknown argument: ${a}`); process.exit(2); }
  }
  return out;
}

// ---------------------------------------------------------------------------
// In-page library, installed by an init script before any page script runs.
// It records which elements get pointer listeners (for W9 and drag handles),
// and exposes window.__wda: enumerate widgets, snapshot one, act on a control.
// ---------------------------------------------------------------------------
function inPageLib() {
  const listeners = new WeakMap();
  const orig = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function addEventListener(type, fn, opts) {
    try {
      let s = listeners.get(this);
      if (!s) listeners.set(this, (s = new Set()));
      s.add(type);
    } catch { /* non-object receivers */ }
    return orig.call(this, type, fn, opts);
  };

  const DOWN = ['pointerdown', 'mousedown', 'touchstart'];
  const hasDown = (el) => {
    const s = listeners.get(el);
    return (s && DOWN.some((t) => s.has(t))) || !!(el.onpointerdown || el.onmousedown || el.ontouchstart);
  };
  const hasClick = (el) => {
    const s = listeners.get(el);
    return (s && s.has('click')) || !!el.onclick;
  };
  const SKIP_TEXT = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TITLE', 'DESC', 'TEXTAREA', 'CODE', 'PRE', 'OPTION', 'SELECT', 'TEMPLATE', 'annotation']);
  const isSvg = (el) => el instanceof SVGElement && !el.closest('foreignObject');
  const visible = (el) => {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  function topWidgets() {
    // js/quiz.js gives quiz hosts the .widget class too; they are not widgets.
    return [...document.querySelectorAll('.widget')].filter((w) => !w.parentElement.closest('.widget') && !w.closest('.quiz'));
  }
  function widget(key) {
    return topWidgets()[key];
  }

  // Visible text with each KaTeX formula as one ⟦tex⟧ token (its TeX source,
  // whitespace removed), so formulas count as one word and changes in them show.
  function stateText(root) {
    let out = '';
    const walk = (n) => {
      if (n.nodeType === 3) { out += n.data; return; }
      if (n.nodeType !== 1) return;
      if (SKIP_TEXT.has(n.tagName)) return;
      if (n.classList.contains('katex')) {
        const ann = n.querySelector('annotation');
        out += ` ⟦${(ann ? ann.textContent : n.textContent).replace(/\s+/g, '')}⟧ `;
        return;
      }
      if (n.classList.contains('katex-mathml')) return;
      if (!n.checkVisibility({ visibilityProperty: true })) return;
      const block = /^(DIV|P|LI|TR|BR|H\d)$/.test(n.tagName);
      if (block) out += ' ';
      for (const c of n.childNodes) walk(c);
      if (block) out += ' ';
    };
    walk(root);
    return out.replace(/\s+/g, ' ').trim();
  }

  // Visible text runs outside KaTeX: the input for W5 and W12.
  function textRuns(w) {
    const runs = [];
    const tw = document.createTreeWalker(w, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const p = n.parentElement;
      if (!p || p.closest('.katex')) continue;
      let skip = false;
      for (let e = p; e && e !== w; e = e.parentElement) if (SKIP_TEXT.has(e.tagName)) { skip = true; break; }
      if (skip) continue;
      const t = n.data.replace(/\s+/g, ' ').trim();
      if (!t || !visible(p)) continue;
      runs.push({ t, svg: isSvg(p), tag: p.tagName.toLowerCase() + (typeof p.className === 'string' && p.className ? '.' + p.className.split(' ')[0] : '') });
    }
    // A native <select> shows its chosen option's text as plain text.
    for (const s of w.querySelectorAll('select')) {
      if (!visible(s)) continue;
      const o = s.options[s.selectedIndex];
      if (o && o.text.trim()) runs.push({ t: o.text.trim(), svg: false, tag: 'select' });
    }
    return runs;
  }

  const READOUT_SEL = '.readout, output, [aria-live], .note, .ok, .bad';
  function readouts(w) {
    const all = [...w.querySelectorAll(READOUT_SEL)].filter((e) => !e.closest('button, .ks-popup'));
    return all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
  }
  const readoutKind = (e) => (e.matches('.readout') ? '.readout' : e.matches('output') ? 'output' : e.matches('[aria-live]') ? '[aria-live]' : e.matches('.note') ? '.note' : e.matches('.ok') ? '.ok' : '.bad');

  const FORM_SEL = 'button, [role=button], input, select, textarea';
  // Controls in a fixed document order, so an index names the same control
  // across calls as long as the widget does not rebuild its markup.
  function controls(w) {
    const out = [];
    for (const el of w.querySelectorAll(FORM_SEL)) {
      if (el.closest('.ks-popup') || el.classList.contains('ks-button')) continue;
      let kind;
      if (el.tagName === 'SELECT') kind = 'select';
      else if (el.tagName === 'TEXTAREA') kind = 'text';
      else if (el.tagName === 'INPUT') {
        const t = (el.type || 'text').toLowerCase();
        kind = t === 'range' ? 'range' : (t === 'checkbox' || t === 'radio') ? 'checkbox' : t === 'number' ? 'number'
          : (t === 'button' || t === 'submit' || t === 'reset') ? 'button' : t === 'hidden' ? null : 'text';
      } else kind = 'button';
      if (kind) out.push({ el, kind });
    }
    // Pointer targets inside figures: drag handles (own down listener or a
    // grab/move cursor), clickable marks, and figure-level gestures.
    const figs = [...w.querySelectorAll('svg, canvas')].filter((f) => !f.closest(FORM_SEL) && !(f.parentElement && f.parentElement.closest('svg')));
    let handles = 0, clicks = 0;
    for (const f of figs) {
      const inner = f.tagName === 'canvas' || f.tagName === 'CANVAS' ? [] : f.querySelectorAll('*');
      for (const el of inner) {
        if (handles >= 3 && clicks >= 2) break;
        if (!(el instanceof SVGGraphicsElement) || el.tagName === 'g' && !hasDown(el) && !hasClick(el)) continue;
        // cursor is inherited: only a cursor the element sets itself marks it.
        const cur = getComputedStyle(el).cursor;
        const ownCur = el.parentElement && getComputedStyle(el.parentElement).cursor !== cur ? cur : '';
        if (handles < 3 && (hasDown(el) || ownCur === 'grab' || ownCur === 'move' || ownCur === 'grabbing')) { out.push({ el, kind: 'handle' }); handles++; }
        else if (clicks < 2 && (hasClick(el) || ownCur === 'pointer') && el.tagName !== 'text') { out.push({ el, kind: 'figure-click' }); clicks++; }
      }
      if (hasDown(f)) out.push({ el: f, kind: 'figure' });
      else if (hasClick(f)) out.push({ el: f, kind: 'figure-click' });
    }
    return out;
  }

  function accName(el) {
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = lb.split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean).map((e) => stateText(e)).join(' ').trim();
      if (t) return t;
    }
    const al = el.getAttribute('aria-label');
    if (al && al.trim()) return al.trim();
    if (el.labels && el.labels.length) {
      const t = [...el.labels].map((l) => stateText(l)).join(' ').trim();
      if (t) return t;
    }
    if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || (el.tagName === 'INPUT' && /^(button|submit|reset)$/.test(el.type))) {
      // stateText reads only rendered text, so a hidden button (a "next goal"
      // shown later) would look unnamed; its own text is still its name.
      const t = el.tagName === 'INPUT' ? el.value : (stateText(el) || (visible(el) ? '' : el.textContent));
      if (t && t.trim()) return t.trim();
      const svgTitle = el.querySelector('svg title');
      if (svgTitle && svgTitle.textContent.trim()) return svgTitle.textContent.trim();
    }
    const title = el.getAttribute('title');
    if (title && title.trim()) return title.trim();
    if (el.placeholder) return el.placeholder;
    return '';
  }

  function figureAlt(f) {
    if (f.getAttribute('aria-hidden') === 'true') return false;
    if ((f.getAttribute('aria-label') || '').trim()) return true;
    const lb = f.getAttribute('aria-labelledby');
    if (lb && lb.split(/\s+/).some((id) => (document.getElementById(id)?.textContent || '').trim())) return true;
    if (f.tagName.toLowerCase() === 'svg') {
      const t = [...f.children].find((c) => c.tagName === 'title');
      return !!(t && t.textContent.trim());
    }
    return !!f.textContent.trim(); // canvas fallback content
  }

  // Hash of everything observable inside the widget except the controls
  // themselves (a button toggling its own "active" class is not a response):
  // element tags, attributes, text, and a 64×48 downsample of every canvas.
  const scratch = document.createElement('canvas');
  scratch.width = 64; scratch.height = 48;
  function fnv(str, h = 0x811c9dc5) {
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function snapshot(key) {
    const w = widget(key);
    if (!w) return null;
    let h = 0x811c9dc5;
    const walk = (n) => {
      if (n.nodeType === 3) { h = fnv(n.data, h); return; }
      if (n.nodeType !== 1) return;
      if (n.matches('button, input, select, textarea, .ks-button, .ks-popup, [role=button]')) {
        // A control's own label and focus styling are noise, but a toggle or
        // option button announcing its state (picked, pressed) is a change
        // the reader sees: picking an answer in a button group is not dead.
        for (const a of ['aria-pressed', 'aria-checked', 'aria-selected']) if (n.hasAttribute(a)) h = fnv(a + '=' + n.getAttribute(a), h);
        return;
      }
      h = fnv(n.tagName, h);
      for (const a of n.attributes) if (!a.name.startsWith('data-wda')) h = fnv(a.name + '=' + a.value, h);
      for (const c of n.childNodes) walk(c);
    };
    walk(w);
    let ch = 0x811c9dc5;
    const cx = scratch.getContext('2d', { willReadFrequently: true });
    for (const c of w.querySelectorAll('canvas')) {
      try {
        cx.clearRect(0, 0, 64, 48);
        cx.drawImage(c, 0, 0, 64, 48);
        const d = cx.getImageData(0, 0, 64, 48).data;
        let s = '';
        for (let i = 0; i < d.length; i += 4) s += String.fromCharCode(d[i], d[i + 1], d[i + 2], d[i + 3]);
        ch = fnv(s, ch);
      } catch { /* tainted or zero-size canvas */ }
    }
    return { dom: h, canvas: ch, readouts: readouts(w).map((r) => stateText(r)) };
  }

  // Drawn marks in the widget's largest figure, for the dead-start heuristic.
  function figureMarks(w) {
    const figs = [...w.querySelectorAll('svg, canvas')].filter((f) => !f.closest(FORM_SEL) && !(f.parentElement && f.parentElement.closest('svg')) && visible(f));
    if (!figs.length) return null;
    const area = (f) => { const r = f.getBoundingClientRect(); return r.width * r.height; };
    const f = figs.sort((a, b) => area(b) - area(a))[0];
    if (area(f) < 60 * 40) return null;
    if (f.tagName.toLowerCase() === 'canvas') {
      const cx = scratch.getContext('2d', { willReadFrequently: true });
      try {
        cx.clearRect(0, 0, 64, 48);
        cx.drawImage(f, 0, 0, 64, 48);
        const d = cx.getImageData(0, 0, 64, 48).data;
        const colours = new Set();
        for (let i = 0; i < d.length; i += 4) colours.add((d[i] << 24) | (d[i + 1] << 16) | (d[i + 2] << 8) | d[i + 3]);
        return { kind: 'canvas', marks: colours.size > 1 ? colours.size : 0 };
      } catch { return null; }
    }
    const fr = f.getBoundingClientRect();
    let marks = 0, lone = null;
    for (const el of f.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect, text, image, use')) {
      if (el.closest('defs, marker, clipPath, mask, pattern, symbol')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (el.tagName === 'rect' && r.width * r.height > 0.85 * fr.width * fr.height) continue; // background
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      marks++;
      if (marks === 1) lone = { text: el.tagName === 'text', span: Math.max(r.width / fr.width, r.height / fr.height) };
      if (marks > 3) break;
    }
    return { kind: 'svg', marks, lone };
  }

  // Rendered font sizes of visible text. HTML: computed font-size. SVG <text>:
  // computed font-size (user units) × the CTM's linear scale, which is what
  // the viewBox scaling does to the glyphs. KaTeX counts at its .katex root;
  // sub/superscripts inside a formula and <tspan> size changes are not labels.
  function fonts(key) {
    const w = widget(key);
    const sizes = [];
    for (const el of w.querySelectorAll('*')) {
      if (el.closest('.katex') && !el.classList.contains('katex')) continue;
      if (SKIP_TEXT.has(el.tagName)) continue;
      let size;
      if (el instanceof SVGElement && !el.closest('foreignObject')) {
        if (el.tagName !== 'text') continue;
        if (!el.textContent.trim()) continue;
        const m = el.getScreenCTM();
        if (!m) continue;
        size = parseFloat(getComputedStyle(el).fontSize) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      } else {
        const own = el.classList.contains('katex') || [...el.childNodes].some((c) => c.nodeType === 3 && c.data.trim());
        if (!own) continue;
        size = parseFloat(getComputedStyle(el).fontSize);
      }
      if (!size || !visible(el)) continue;
      sizes.push({ size, t: (el.classList.contains('katex') ? '[formula]' : el.textContent.trim()).slice(0, 40) });
    }
    // Text drawn on a 2D canvas, from lib/canvas-recorder.mjs: its font size
    // in bitmap px times the canvas's CSS scale.
    for (const c of w.querySelectorAll('canvas')) {
      if (!window.__mvCanvas || window.__mvCanvas.kind(c) !== '2d' || !c.width || !visible(c)) continue;
      const scale = c.getBoundingClientRect().width / c.width;
      for (const t of window.__mvCanvas.texts(c)) sizes.push({ size: t.fontPx * scale, t: t.text.trim().slice(0, 40) });
    }
    if (!sizes.length) return { min: null, under11: 0, under9: 0, n: 0, minText: '' };
    sizes.sort((a, b) => a.size - b.size);
    return { min: Math.round(sizes[0].size * 10) / 10, under11: sizes.filter((s) => s.size < 11).length, under9: sizes.filter((s) => s.size < 9).length, n: sizes.length, minText: sizes[0].t };
  }

  function inventory(key) {
    const w = widget(key);
    const hd = w.querySelector('.hd');
    const hintEl = (hd || w).querySelector('.hint');
    const ttlEl = (hd || w).querySelector('.ttl');
    const ctl = controls(w).map(({ el, kind }, i) => {
      const name = accName(el);
      const vis = kind === 'select' && el.parentElement && el.parentElement.querySelector('.ks-button') ? visible(el.parentElement.querySelector('.ks-button')) : visible(el);
      return {
        i, kind, name: name.slice(0, 60), visible: vis,
        disabled: !!el.disabled,
        focusable: el.tabIndex >= 0,
        label: (kind === 'button' ? stateText(el) : el.getAttribute('aria-label') || el.id || el.tagName.toLowerCase()).slice(0, 40),
      };
    });
    const figs = [...w.querySelectorAll('svg, canvas')].filter((f) => !f.closest(FORM_SEL) && !(f.parentElement && f.parentElement.closest('svg')) && visible(f)
      && f.getBoundingClientRect().width >= 60 && f.getBoundingClientRect().height >= 40);
    const pointerFigure = figs.some((f) => hasDown(f) || hasClick(f) || [...(f.tagName.toLowerCase() === 'svg' ? f.querySelectorAll('*') : [])].some((e) => hasDown(e) || hasClick(e)));
    const runs = textRuns(w);
    const ro = readouts(w);
    return {
      id: w.id || '',
      title: ttlEl ? stateText(ttlEl) : '',
      hint: hintEl && visible(hintEl) ? stateText(hintEl) : (hintEl ? stateText(hintEl) : null),
      hintVisible: !!(hintEl && visible(hintEl)),
      controls: ctl,
      figures: figs.length,
      figuresWithoutAlt: figs.filter((f) => !figureAlt(f)).length,
      pointerFigure,
      readoutKinds: ro.map(readoutKind),
      runs,
      words: runs.reduce((n, r) => n + r.t.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length, 0)
        + w.querySelectorAll('.katex').length,
      height: Math.round(w.getBoundingClientRect().height),
      marks: figureMarks(w),
    };
  }

  // Perform control `i` of widget `key`. In-page actions (click, set value)
  // happen here; pointer gestures return viewport coordinates for the driver's
  // real mouse. attempt 1 moves the other way / picks another option.
  function act(key, i, attempt) {
    const w = widget(key);
    const c = controls(w)[i];
    if (!c) return { status: 'gone' };
    const { el, kind } = c;
    if (el.disabled) return { status: 'disabled' };
    // A <select> replaced by js/katex-select.js is hidden behind its .ks-button.
    const face = kind === 'select' && el.parentElement && el.parentElement.querySelector('.ks-button');
    if (kind !== 'handle' && kind !== 'figure' && kind !== 'figure-click' && !visible(face || el)) return { status: 'hidden' };
    const fire = () => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    if (kind === 'button' || kind === 'checkbox') {
      // An SVG <g role="button"> (a tappable dot or node) has no .click().
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      return { status: 'done' };
    }
    if (kind === 'range') {
      const min = +el.min || 0, max = el.max === '' ? 100 : +el.max, v = +el.value;
      const frac = (v - min) / ((max - min) || 1);
      const target = (attempt === 0) === (frac < 0.5) ? min + 0.8 * (max - min) : min + 0.2 * (max - min);
      el.value = String(target);
      if (+el.value === v) el.value = String(v === max ? min : max);
      fire();
      return { status: 'done' };
    }
    if (kind === 'select') {
      const opts = [...el.options].map((o, k) => (o.disabled ? -1 : k)).filter((k) => k >= 0);
      if (opts.length < 2) return { status: 'disabled' };
      const pos = opts.indexOf(el.selectedIndex);
      el.selectedIndex = opts[(pos + 1 + attempt) % opts.length];
      fire();
      return { status: 'done' };
    }
    if (kind === 'number') {
      try { if (attempt === 0) el.stepUp(); else { el.stepDown(); el.stepDown(); } } catch { el.value = String((+el.value || 0) + (attempt ? -2 : 1)); }
      fire();
      return { status: 'done' };
    }
    if (kind === 'text') return { status: 'skip' };
    // Pointer gestures.
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return { status: 'hidden' };
    // The retry drags further: a handle that snaps to a lattice (cells of 60–90 px
    // as rendered, e.g. polytopes-and-ehrhart's Pick triangle) springs back from a
    // move shorter than half a cell.
    if (kind === 'handle') return { status: 'pointer', x: r.x + r.width / 2, y: r.y + r.height / 2, drag: attempt ? [-120, -80] : [40, 25] };
    if (kind === 'figure') {
      return attempt === 0
        ? { status: 'pointer', x: r.x + r.width * 0.45, y: r.y + r.height * 0.45, drag: [Math.min(80, r.width * 0.2), Math.min(40, r.height * 0.15)] }
        : { status: 'pointer', x: r.x + r.width * 0.3, y: r.y + r.height * 0.35, drag: null };
    }
    return { status: 'pointer', x: r.x + r.width / 2, y: r.y + r.height / 2, drag: null }; // figure-click
  }

  // W6 frame: elements of the widget's figures whose screen box pokes more
  // than 1 px past their figure's frame (SVG elements, HTML labels positioned
  // over a figure, text drawn on a 2D canvas), with the facts frameOverflow in
  // lib/widget-design-rules.mjs needs to judge them. Collected by the shared
  // lib/figure-frames.mjs, installed as an init script before this one.
  function overflow(key) {
    return window.__mvFigureFrames(widget(key)).recs;
  }
  // Canvases in the widget whose drawing the checks cannot read (WebGL, or 2D
  // drawn before the recorder could see it): listed, never counted clean.
  function unjudgedCanvases(key) {
    return window.__mvFigureFrames(widget(key)).unjudged;
  }

  // Drive control i to its n-th extreme state for the W6 frame check: a slider
  // or number field to its minimum (n = 0) and maximum (n = 1), a select to
  // its n-th option, a stepping button clicked once more. 'end' when there is
  // no n-th state.
  function extreme(key, i, n) {
    const c = controls(widget(key))[i];
    if (!c) return 'end';
    const { el, kind } = c;
    const face = kind === 'select' && el.parentElement && el.parentElement.querySelector('.ks-button');
    if (el.disabled || !visible(face || el)) return 'end';
    const fire = () => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    if (kind === 'range' || kind === 'number') {
      if (n > 1) return 'end';
      const lim = n === 0 ? el.min : el.max;
      if (lim === '' && kind === 'number') return 'skip';
      el.value = lim === '' ? (n === 0 ? '0' : '100') : lim;
      fire();
      return 'done';
    }
    if (kind === 'select') {
      if (n >= Math.min(el.options.length, 12)) return 'end';
      if (el.options[n].disabled) return 'skip';
      el.selectedIndex = n;
      fire();
      return 'done';
    }
    if (kind === 'button') {
      if (n >= 10) return 'end';
      el.click();
      return 'done';
    }
    return 'end';
  }

  function count() { return topWidgets().length; }
  function scrollTo(key) { const w = widget(key); if (w) w.scrollIntoView({ block: 'start' }); }
  function settle(ms) { return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms)))); }

  window.__wda = { count, scrollTo, settle, snapshot, inventory, act, fonts, overflow, unjudgedCanvases, extreme };
}

// ---------------------------------------------------------------------------

// Buttons that walk the figure forward a step (the extreme pass clicks them up
// to ten times): their last states are where a growing drawing leaves its frame.
const STEPPER_LABEL = /next|step|forward|advance|more|grow|add|iterate|refine|deeper|level|zoom in|[▶►→›»+]/i;
const NOT_STEPPER = /prev|back|reset|clear|undo|remove|play|pause|stop|run|animate|auto|random|shuffle|share|copy|export|←|‹|«/i;
const EXTREME_BUDGET_MS = 8000;
const MAX_FRAME_CANDIDATES = 400;

const sameSnap = (a, b) => a && b && a.dom === b.dom && a.canvas === b.canvas;

async function perform(page, key, i, attempt) {
  const r = await page.evaluate(([k, j, a]) => window.__wda.act(k, j, a), [key, i, attempt]);
  if (r.status === 'pointer') {
    await page.mouse.move(r.x, r.y);
    if (r.drag) {
      await page.mouse.down();
      for (let s = 1; s <= 8; s++) await page.mouse.move(r.x + (r.drag[0] * s) / 8, r.y + (r.drag[1] * s) / 8);
      await page.mouse.up();
    } else {
      await page.mouse.down();
      await page.mouse.up();
    }
    // Leave the pointer off the figure so a hover highlight is not mistaken
    // for the next control's effect.
    await page.mouse.move(2, 2);
    return 'done';
  }
  return r.status;
}

async function auditWidget(page, key) {
  await page.evaluate((k) => window.__wda.scrollTo(k), key);
  await page.evaluate((ms) => window.__wda.settle(ms), 150);
  const inv = await page.evaluate((k) => window.__wda.inventory(k), key);
  const fontsWide = await page.evaluate((k) => window.__wda.fonts(k), key);
  const readoutStates = inv.readoutKinds.map(() => []);
  const record = (snap) => { if (snap) snap.readouts.forEach((t, j) => { if (readoutStates[j]) readoutStates[j].push(t); }); };

  // W6 frame candidates, in every state the driver reaches, deduplicated.
  const frameCands = [];
  const seenCand = new Set();
  const grab = async (state) => {
    const xs = await page.evaluate((k) => window.__wda.overflow(k), key).catch(() => []);
    for (const rec of xs) {
      const id = JSON.stringify(rec);
      if (seenCand.has(id) || frameCands.length >= MAX_FRAME_CANDIDATES) continue;
      seenCand.add(id);
      frameCands.push({ state, rec });
    }
  };
  const unjudged = new Map();
  const noteUnjudged = async () => {
    const xs = await page.evaluate((k) => window.__wda.unjudgedCanvases(k), key).catch(() => []);
    for (const c of xs) unjudged.set(`${c.id}|${c.kind}|${c.w}x${c.h}`, c);
  };
  const s0 = await page.evaluate((k) => window.__wda.snapshot(k), key);
  record(s0);
  await grab('load');
  await noteUnjudged();
  await page.waitForTimeout(STABILITY_MS);
  const s1 = await page.evaluate((k) => window.__wda.snapshot(k), key);
  const animated = !sameSnap(s0, s1);
  record(s1);

  const t0 = Date.now();
  const controls = inv.controls.map((c) => ({ ...c, status: 'unknown', why: '' }));
  const exercisable = (c) => c.kind !== 'text';
  let prev = s1;
  let exercised = false;
  // patience: how long to keep polling for a change (the retry waits for a
  // "play" whose first frame comes a second later).
  const tryOne = async (c, attempt, patience = 0) => {
    const st = await perform(page, key, c.i, attempt);
    if (st !== 'done') return st;
    exercised = true;
    await page.evaluate((ms) => window.__wda.settle(ms), SETTLE_MS);
    let after = await page.evaluate((k) => window.__wda.snapshot(k), key);
    for (let waited = 0; sameSnap(prev, after) && waited < patience; waited += 150) {
      await page.waitForTimeout(150);
      after = await page.evaluate((k) => window.__wda.snapshot(k), key);
    }
    record(after);
    await grab(`${c.kind} ${c.label}`);
    const changed = !sameSnap(prev, after);
    prev = after;
    return changed ? 'live' : 'dead';
  };
  for (const c of controls.slice(0, MAX_CONTROLS)) {
    if (!exercisable(c)) { c.status = 'skip'; continue; }
    if (Date.now() - t0 > WIDGET_BUDGET_MS) { c.why = 'budget'; break; }
    // Buttons get patience on the first try as well: a play/stop toggle
    // clicked again on the retry would stop what the first click started.
    const st = await tryOne(c, 0, c.kind === 'button' ? 1000 : 0);
    c.status = st === 'gone' || st === 'hidden' ? 'unknown' : st;
    if (st === 'gone' || st === 'hidden') c.why = st;
  }
  // Retry each dead control once, after moving the widget with a live
  // control (a "reset" at the initial state, a "prev" at step 0 or the
  // already-selected option of a button group is not dead), polling for up to
  // 1.5 s (a "play" whose first frame comes late). The mover is the nearest
  // live control after the dead one, usually the next option in its group.
  for (const c of controls.filter((x) => x.status === 'dead')) {
    if (Date.now() - t0 > WIDGET_BUDGET_MS * 1.5) { c.status = 'unknown'; c.why = 'budget'; continue; }
    const live = controls.filter((x) => x.status === 'live' && x !== c);
    const mover = live.find((x) => x.i > c.i) || live[live.length - 1];
    if (mover) await tryOne(mover, 1);
    const st = await tryOne(c, 1, 1500);
    c.status = st === 'live' ? 'live' : st === 'dead' ? 'dead' : 'unknown';
    if (c.status !== 'dead') continue;
    // Not provably dead: an action whose effect is outside the widget, a
    // field that waits for "Apply". (Undo-style buttons: see measure().)
    if (/share|copy|link|export|download|print|full ?screen|save/i.test(c.label)) { c.status = 'unknown'; c.why = 'acts outside the widget'; }
    else if (c.kind === 'number' || (c.kind === 'select' && controls.some((x) => x.kind === 'button'))) { c.status = 'unknown'; c.why = 'input field (may wait for a button)'; }
  }
  // A widget that changes on its own makes "nothing changed" unprovable.
  if (animated) for (const c of controls) if (c.status === 'dead') { c.status = 'unknown'; c.why = 'animated'; }

  await noteUnjudged();
  const after = await page.evaluate((k) => window.__wda.inventory(k), key);
  // Labels drawn only in later states count too: keep the smaller measurement.
  const fontsAfter = await page.evaluate((k) => window.__wda.fonts(k), key);
  const fontsWideMin = fontsAfter.min != null && (fontsWide.min == null || fontsAfter.min < fontsWide.min) ? fontsAfter : fontsWide;

  // Extreme pass for the W6 frame check, after every other fact is taken:
  // sliders and number fields at both ends, every option of a select,
  // stepping buttons clicked through their last states.
  const tx = Date.now();
  for (const c of inv.controls) {
    const stepper = c.kind === 'button' && STEPPER_LABEL.test(c.label + ' ' + c.name) && !NOT_STEPPER.test(c.label + ' ' + c.name);
    if (!['range', 'number', 'select'].includes(c.kind) && !stepper) continue;
    for (let n = 0; Date.now() - tx < EXTREME_BUDGET_MS; n++) {
      const st = await page.evaluate(([k, j, m]) => window.__wda.extreme(k, j, m), [key, c.i, n]).catch(() => 'end');
      if (st === 'end') break;
      if (st !== 'done') continue;
      await page.evaluate((ms) => window.__wda.settle(ms), SETTLE_MS);
      await grab(`${c.kind} ${c.label}${c.kind === 'range' || c.kind === 'number' ? (n ? ' at max' : ' at min') : c.kind === 'select' ? ` option ${n + 1}` : ` ×${n + 1}`}`);
    }
  }
  return {
    key, id: inv.id, title: inv.title, hint: inv.hint, hintVisible: inv.hintVisible,
    animated, exercised,
    controls: controls.map(({ i, kind, name, visible, disabled, focusable, label, status, why }) => ({ i, kind, name, visible, disabled, focusable, label, status, why })),
    figures: inv.figures, figuresWithoutAlt: inv.figuresWithoutAlt, pointerFigure: inv.pointerFigure,
    readouts: inv.readoutKinds.map((kind, j) => ({ kind, states: [...new Set(readoutStates[j])].slice(0, 12) })),
    runsLoad: inv.runs, runsAfter: after.runs,
    words: inv.words, height: inv.height, marks: inv.marks,
    fontsWide: fontsWideMin,
    frameCands,
    unjudgedCanvases: [...unjudged.values()],
  };
}

async function auditPage(browser, origin, slug) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, colorScheme: 'dark' });
  const errors = [];
  const t = Date.now();
  let page = null;
  try {
    const external = await blockExternalRequests(context, origin);
    await context.addInitScript(seedRandomInitScript, RANDOM_SEED);
    await context.addInitScript(canvasRecorderInitScript);
    await context.addInitScript(figureFramesInitScript);
    await context.addInitScript(inPageLib);
    context.on('page', (p) => { if (page && p !== page) p.close().catch(() => {}); });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message.split('\n')[0]}`));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const url = `${origin}/${slug}.html`;
    await page.goto(url, { waitUntil: 'load', timeout: NAV_TIMEOUT_MS });
    await page.waitForTimeout(500);
    const n = await page.evaluate(() => window.__wda.count());
    const widgets = [];
    const deadline = Date.now() + PAGE_TIMEOUT_MS;
    let stuckPage = false;
    for (let k = 0; k < n; k++) {
      if (Date.now() > deadline) { errors.push(`page budget exceeded at widget ${k}/${n}`); break; }
      // A page script stuck in a loop (some control setting the driver reached)
      // blocks every later evaluate; give up on the page rather than hang.
      let timer;
      const stuck = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`stuck: no answer from the page in ${WIDGET_TIMEOUT_MS / 1000} s`)), WIDGET_TIMEOUT_MS); });
      try {
        widgets.push(await Promise.race([auditWidget(page, k), stuck]));
      } catch (err) {
        errors.push(`widget ${k}: ${err.message.split('\n')[0]}`);
        if (err.message.startsWith('stuck')) { stuckPage = true; break; }
      } finally {
        clearTimeout(timer);
      }
      if (page.url().split('#')[0] !== url) {
        errors.push(`widget ${k} navigated to ${page.url()}; stopped`);
        break;
      }
    }
    // Label sizes again at phone width, after the widgets have been handled.
    if (stuckPage) return { page: slug, ms: Date.now() - t, errors: [...errors, ...external], widgets };
    await page.setViewportSize(NARROW);
    await page.waitForTimeout(500);
    for (const w of widgets) {
      w.fontsNarrow = await page.evaluate((k) => window.__wda.fonts(k), w.key).catch(() => null);
    }
    errors.push(...external);
    return { page: slug, ms: Date.now() - t, errors, widgets };
  } catch (err) {
    errors.push(`page failed: ${err.message.split('\n')[0]}`);
    return { page: slug, ms: Date.now() - t, errors, widgets: [] };
  } finally {
    await context.close().catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Scoring: facts → measurements → failures (lib/widget-design-rules.mjs).

function measure(w) {
  const runs = [...w.runsLoad, ...w.runsAfter];
  const seen = new Set();
  const rawMath = [];
  const caps = [];
  for (const r of runs) {
    const hits = rawMathHits(r.t);
    const key = r.t;
    if (hits.length && !seen.has(key)) { seen.add(key); rawMath.push({ where: r.svg ? 'svg' : 'html', kinds: hits.map((h) => h.kind), text: r.t.slice(0, 140), tag: r.tag }); }
    for (const s of shoutedWords(r.t, new Set())) if (!caps.includes(s)) caps.push(s);
  }
  const shouted = caps.filter((s) => !ACRONYM_ALLOWLIST.has(s));
  const readouts = w.readouts.map((r) => ({ kind: r.kind, ...readoutStats(r.states), load: (r.states[0] || '').slice(0, 300) }))
    .filter((r) => r.maxWords > 0);
  const hintText = w.hint && w.hint.trim() ? w.hint : '';
  const hint = { present: !!hintText && w.hintVisible, words: countWords(hintText), cue: hintCue(hintText.replace(/⟦[^⟧]*⟧/g, 'x')) };
  const marks = w.marks;
  const kinds = new Set(w.controls.map((c) => c.kind));
  const gesture = (kinds.has('handle') || kinds.has('figure') || kinds.has('figure-click') || w.pointerFigure) ? 'pointer'
    : kinds.has('range') ? 'sliders' : kinds.has('select') ? 'selects' : (kinds.has('button') || kinds.has('checkbox')) ? 'buttons only'
      : (kinds.has('number') || kinds.has('text')) ? 'text/number input' : 'no controls';
  // Only form controls are scored for W7 and W11: a figure-level gesture the
  // driver guessed at (drag from the middle) can miss a real handle.
  const formKinds = new Set(['button', 'range', 'select', 'checkbox', 'number']);
  // Undo-style buttons are not scored dead either: the driver cannot reliably
  // build a state they would undo (its "mover" control may itself start the
  // widget afresh, as a graph picker does).
  const undoStyle = /reset|clear|undo|back|prev|restart|refill|restore|stop|pause|home/i;
  const scoredControls = w.controls.map((c) => ({
    ...c,
    status: c.status === 'dead' && (!(formKinds.has(c.kind) || c.kind === 'handle') || undoStyle.test(c.label)) ? 'unknown' : c.status,
  }));
  const m = {
    hint, readouts, rawMath, caps, shouted,
    minFontPx: w.fontsWide ? w.fontsWide.min : null,
    controls: scoredControls,
    deadStart: emptyAtLoad(marks),
    unnamedControls: w.controls.filter((c) => formKinds.has(c.kind) && c.kind !== 'text' && !c.name).length,
    figuresWithoutAlt: w.figuresWithoutAlt,
    exercised: w.exercised,
    gesture,
    frameCut: frameCuts(w.frameCands || []),
    notJudged: w.unjudgedCanvases || [],
  };
  m.failures = widgetFailures(m);
  m.score = m.failures.length;
  return m;
}

// ---------------------------------------------------------------------------
// Report.

const TRUST = [
  ['W1 hint', 'Sees whether a `.hint` line is present and visible and counts its words (facts). The action / look-for cue is a keyword heuristic over a fixed verb list: a hint phrased as "the kernel turns yellow when…" has no cue by this test even if it tells the reader what to watch, and "step" in "step 3 of 5" counts as a verb.'],
  ['W4 readout', 'Counts `.readout`, `output`, `[aria-live]`, `.note`, `.ok` and `.bad` elements (outermost only) — the classes the template and AGENTS.md name; text panels with other classes are not seen, nor is text inside `<pre>` (the two `<pre class="readout">` in the corpus are code-cell outputs). KaTeX formulas count as one word each. "Changed" means the text differed in any state the driver produced; a readout that changes only under an input the driver did not try (a specific drag, typing) is reported as unchanging.'],
  ['W5 untypeset maths', 'Pattern match over visible text outside KaTeX (patterns in lib/widget-design-rules.mjs, unit-tested against prose). Sees HTML and SVG text after load and after the interactions; does not see text in states the driver never reached, tooltips, or maths drawn as canvas pixels.'],
  ['W6 label size', 'Smallest rendered font size: computed font-size for HTML, font-size × the SVG\'s screen scale for SVG `<text>` (glyph size as drawn, independent of which letters a label has, unlike a bounding box). KaTeX is measured at its root; subscripts inside formulas and `<tspan>` size changes are not counted as labels. Text drawn on a 2D canvas (`fillText` / `strokeText`, recorded by lib/canvas-recorder.mjs as the page draws) counts at its font size × the canvas\'s CSS scale; text inside a WebGL scene, or drawn as a path or a pre-rendered image, is not seen.'],
  ['W6 frame', 'An SVG `<text>` (a label) or a circle, ellipse, rect, polygon, path, line, polyline, image or use (a mark) in a widget figure counts as cut off when its screen box extends past the SVG\'s content box (where the browser clips) by more than ' + THRESHOLDS.cutLabelPx + ' px, measured at load, after each control action, and in an extra pass that puts every slider and number field at its minimum and maximum, every select through its options (up to 12) and clicks each stepping button ("next", "step", "▶", …) up to ten times. Never counted: elements that are invisible (display:none, visibility:hidden, opacity 0 on themselves or an ancestor), unpainted (no fill and no stroke, or fully transparent), inside defs/clipPath/mask/marker/pattern/symbol, or under a clip-path, mask or nested `<svg>`. Marks are judged leniently: a path, line or shape spanning more than ' + Math.round(THRESHOLDS.longMarkShare * 100) + '% of the frame in either direction (a curve or axis running off the plot), a rect covering ' + Math.round(THRESHOLDS.backgroundShare * 100) + '% of the frame (a background), and a mark with less than ' + Math.round(THRESHOLDS.cutMarkShare * 100) + '% of its box outside are not counted, and ' + THRESHOLDS.patternMarks + ' or more cut-off marks of one tag in a widget (a lattice, tiling, point cloud or heat-map the frame crops) are counted apart in the breakdown, not judged. A `<text>` box is its font\'s em box, a little taller than the glyphs. **HTML labels** positioned over a figure (an element with text of its own, not in an `<svg>`, taken out of flow by position absolute/fixed inside the nearest container that also holds an `<svg>` or `<canvas>` — JSXGraph\'s and Three.js CSS2DRenderer\'s labels; a KaTeX formula counts once) are judged against the figure they overlap most (or, overlapping none, the figure whose own wrapper holds them) by the same ' + THRESHOLDS.cutLabelPx + ' px rule: cut off when a container clips them, "spilling" when none does and they are drawn outside the frame over whatever is next to it; both fail W6. **Canvas text**: every `fillText` / `strokeText` on a 2D canvas is recorded as the page draws (string, em box after the transform, font size, paint) by an init script installed before the page\'s scripts; a later clearRect, opaque fillRect, putImageData or reset() covering a record\'s box, or a resize, drops it, so the records are what the canvas shows now. A record past the bitmap is a cut-off label (a canvas clips at its bitmap). **Not judged, and listed** under "Canvases not judged": WebGL canvases (text in a scene is pixels) and 2D canvases whose context the recorder did not see. Not seen at all: text drawn on a 2D canvas as a path or a pre-rendered image, or on an OffscreenCanvas; HTML labels that stay in normal flow; states reached only by dragging a specific handle or by combining controls; animation frames other than the one sampled.'],
  ['W7 dead controls', 'A control is dead when exercising it twice (once more after another control moved the widget) changed nothing in the widget\'s DOM text, attributes, SVG geometry or canvas pixels (64×48 downsample), excluding the controls themselves. Widgets that change on their own are not judged. Only buttons, sliders, selects, checkboxes, number inputs and drag handles with their own pointer listener are scored (a handle is dragged 40×25 px, then 120×80 px the other way, so one that snaps to a coarse lattice still moves); figure-level gestures are guessed (drag from the middle, click at one point) and never scored dead. Not called dead: hidden controls, controls in widgets that change on their own, share/copy/export-style buttons, undo-style buttons (reset, clear, back, …: the driver cannot reliably build a state for them to undo), and number inputs (and selects in widgets that have a button) that may only take effect when a button is pressed. A control whose response comes later than 1.5 s, or lands outside its widget, is reported dead.'],
  ['W7 dead start', 'Heuristic: the widget\'s largest SVG shows no mark (background rects excluded) or a single one that is not a picture (a lone label, or a shape spanning under a fifth of the figure), or its largest canvas is a single colour, after the widget is scrolled into view.'],
  ['W9 gesture', 'Classification only, not scored: "pointer" when a figure or any element inside it has a pointer/mouse/touch or click listener (recorded by wrapping addEventListener before page scripts run, plus on* properties) or a grab/move cursor. Listeners attached to document or window and delegated to the figure are not seen.'],
  ['W11', 'Accessible name approximated in the page (aria-labelledby, aria-label, `<label>`, button text, title, placeholder), not the browser\'s full accessible-name algorithm. Figures: an SVG ≥ 60×40 px needs a direct `<title>`, aria-label or aria-labelledby; aria-hidden counts as missing. Keyboard reachability of drag handles is recorded but not scored.'],
  ['W12 capitals', 'Whole words of five or more capital letters in visible widget text outside KaTeX, minus the acronym allowlist below. Four-letter shouting ("NOT", "ONLY") is not caught.'],
];

function pct(n, d) { return d ? `${((100 * n) / d).toFixed(1)}%` : '—'; }
function esc(s) { return String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' '); }

function buildReport(results, meta, sectionOf) {
  const pages = results.map((p) => ({ ...p, widgets: p.widgets.map((w) => ({ ...w, m: measure(w) })) }));
  const all = pages.flatMap((p) => p.widgets.map((w) => ({ page: p.page, w })));
  const N = all.length;
  const fails = (rule) => all.filter(({ w }) => w.m.failures.some((f) => f.rule === rule));
  const L = [];
  L.push('# Widget design audit', '');
  L.push(`Generated by \`scripts/audit-widget-design.mjs\` — do not edit; rerun it. Rules: [docs/design-principles.md](../docs/design-principles.md).`, '');
  L.push(`- Commit: \`${meta.commit}\`; ${pages.length} topic pages, ${N} widgets${meta.partial ? ' (**partial run**)' : ''}.`);
  L.push(`- Headless Chromium, ${VIEWPORT.width}×${VIEWPORT.height}, dark theme, \`Math.random\` seeded; label sizes re-measured at ${NARROW.width}×${NARROW.height}.`);
  L.push(`- Run time: ${meta.runTime}. Page errors seen during the run: ${pages.reduce((n, p) => n + p.errors.length, 0)} (listed at the end).`);
  L.push(`- Score: the number of rules a widget fails (W1, W4, W5, W6, W7, W11, W12; at most 7). A page's score is the sum over its widgets.`, '');

  // 1. Totals.
  const sub = (pred) => all.filter(({ w }) => pred(w)).length;
  L.push('## 1. Corpus totals per rule', '');
  L.push('| Rule | Fails when | Widgets failing | Share |', '|---|---|---:|---:|');
  const t = THRESHOLDS;
  const rows = [
    ['W1', 'no visible hint line, or the hint has no action / look-for cue (heuristic)'],
    ['W4', `a readout exceeds ${t.readoutMaxWords} words; or has ≥ ${t.readoutStaticMinWords} words and never changed while controls were exercised; or changes but keeps ≥ ${t.readoutStaticWords} never-changing words`],
    ['W5', 'any visible text run outside KaTeX matches a raw-TeX / ASCII-maths pattern'],
    ['W6', `smallest rendered text < ${t.minFontPx} px at 1280 px, or a label or mark cut off by its figure's frame in any state the driver reached`],
    ['W7', 'a scored control changed nothing after two tries, or the figure is empty at load (heuristic)'],
    ['W11', 'a form control has no accessible name, or a figure has no text alternative'],
    ['W12', 'a 5+-letter all-capitals word not on the acronym allowlist'],
  ];
  for (const [r, why] of rows) { const n = fails(r).length; L.push(`| ${r} | ${why} | ${n} | ${pct(n, N)} |`); }
  L.push('');
  L.push('Breakdown:', '');
  const ws = all.map(({ w }) => w);
  L.push(`- **W1**: hint missing ${sub((w) => !w.m.hint.present)}; present but no cue ${sub((w) => w.m.hint.present && !w.m.hint.cue.imperative && !w.m.hint.cue.lookFor)}. Hint length: median ${median(ws.filter((w) => w.m.hint.present).map((w) => w.m.hint.words))} words, > 25 words ${sub((w) => w.m.hint.words > 25)}.`);
  const ro = ws.flatMap((w) => w.m.readouts);
  L.push(`- **W4**: ${ro.length} readouts with text in ${sub((w) => w.m.readouts.length > 0)} widgets. Over ${t.readoutMaxWords} words: ${sub((w) => w.m.readouts.some((r) => r.maxWords > t.readoutMaxWords))} widgets (over 100: ${sub((w) => w.m.readouts.some((r) => r.maxWords > 100))}, over 200: ${sub((w) => w.m.readouts.some((r) => r.maxWords > 200))}). Never changed although controls were exercised (≥ ${t.readoutStaticMinWords} words): ${sub((w) => w.m.exercised && w.m.readouts.some((r) => !r.changed && r.maxWords >= t.readoutStaticMinWords))}. Readout kinds counted: ${countBy(ro.map((r) => r.kind))}.`);
  L.push(`- **W5**: widgets with untypeset maths in HTML text ${sub((w) => w.m.rawMath.some((h) => h.where === 'html'))}, in SVG text ${sub((w) => w.m.rawMath.some((h) => h.where === 'svg'))}. Hits by pattern: ${countBy(ws.flatMap((w) => w.m.rawMath.flatMap((h) => h.kinds)))}.`);
  const fw = ws.filter((w) => w.fontsWide && w.fontsWide.min != null);
  const fn = ws.filter((w) => w.fontsNarrow && w.fontsNarrow.min != null);
  L.push(`- **W6** at 1280 px: smallest text < 11 px in ${fw.filter((w) => w.fontsWide.min < 11).length} widgets, < 9 px in ${fw.filter((w) => w.fontsWide.min < 9).length}; ${fw.reduce((n, w) => n + w.fontsWide.under11, 0)} text elements under 11 px, ${fw.reduce((n, w) => n + w.fontsWide.under9, 0)} under 9 px. At 390 px (every widget, not a sample): < 11 px in ${fn.filter((w) => w.fontsNarrow.min < 11).length} widgets, < 9 px in ${fn.filter((w) => w.fontsNarrow.min < 9).length}; ${fn.reduce((n, w) => n + w.fontsNarrow.under11, 0)} elements under 11 px, ${fn.reduce((n, w) => n + w.fontsNarrow.under9, 0)} under 9 px.`);
  const cutL = (w, load) => w.m.frameCut.labels.filter((e) => !load || e.state === 'load').length;
  L.push(`- **W6 frame**: label cut off by its figure's frame in ${sub((w) => cutL(w, true) > 0)} widgets at load, ${sub((w) => cutL(w, false) > 0)} in any state reached (${ws.reduce((n, w) => n + cutL(w, false), 0)} labels, ${ws.reduce((n, w) => n + w.m.frameCut.labels.filter((e) => e.whole).length, 0)} of them wholly outside); a mark cut off in ${sub((w) => w.m.frameCut.marks.length > 0)} widgets (${sub((w) => w.m.frameCut.labels.length === 0 && w.m.frameCut.marks.length > 0)} with no label cut off); not judged, a pattern of ${THRESHOLDS.patternMarks}+ cut-off marks of one tag cropped by the frame in ${sub((w) => w.m.frameCut.patternMarks > 0)} widgets. Labels by kind: ${countBy(ws.flatMap((w) => w.m.frameCut.labels.map((e) => ({ text: 'SVG text', 'html-text': 'HTML label', 'canvas-text': 'canvas text' })[e.tag] + (e.spills ? ' (spilling, not clipped)' : ''))))}.`);
  L.push(`- **Not judged**: ${sub((w) => w.m.notJudged.length > 0)} widgets have a canvas whose drawing no check can read (by kind: ${countBy(ws.flatMap((w) => w.m.notJudged.map((c) => c.kind)))}); their W6 results cover everything but that canvas's own pixels. Listed under "Canvases not judged", not counted clean.`);
  const ctl = ws.flatMap((w) => w.m.controls);
  L.push(`- **W7**: ${ctl.filter((c) => c.status === 'dead').length} dead controls in ${sub((w) => w.m.controls.some((c) => c.status === 'dead'))} widgets (by kind: ${countBy(ctl.filter((c) => c.status === 'dead').map((c) => c.kind))}); dead start ${sub((w) => w.m.deadStart)}. Control outcomes: ${countBy(ctl.map((c) => c.status))}. Widgets that change on their own (controls not judged): ${sub((w) => w.animated)}. Figure-level gestures that produced no change (not scored): ${ws.flatMap((w) => w.controls).filter((c) => (c.kind === 'figure' || c.kind === 'figure-click') && c.status === 'dead').length}.`);
  L.push(`- **W9** (not scored): ${countBy(ws.map((w) => w.m.gesture))}.`);
  L.push(`- **W11**: widgets with unnamed form controls ${sub((w) => w.m.unnamedControls > 0)} (${ws.reduce((n, w) => n + w.m.unnamedControls, 0)} controls); with figures lacking a text alternative ${sub((w) => w.m.figuresWithoutAlt > 0)}. Drag handles not keyboard-focusable: ${ctl.filter((c) => c.kind === 'handle' && !c.focusable).length} of ${ctl.filter((c) => c.kind === 'handle').length}.`);
  L.push(`- **W12**: ${sub((w) => w.m.shouted.length > 0)} widgets. Most frequent: ${topCounts(ws.flatMap((w) => w.m.shouted), 15)}.`);
  L.push(`- **Size**: controls per widget median ${median(ws.map((w) => w.controls.length))} (max ${Math.max(0, ...ws.map((w) => w.controls.length))}); rendered height median ${median(ws.map((w) => w.height))} px (> 900 px: ${sub((w) => w.height > 900)}); visible words median ${median(ws.map((w) => w.words))} (> 300: ${sub((w) => w.words > 300)}).`);
  const unjudgedClean = sub((w) => w.m.score === 0 && w.m.notJudged.length > 0);
  L.push(`- Score distribution: ${[0, 1, 2, 3, 4, 5, 6, 7].map((s) => `${s}: ${sub((w) => w.m.score === s)}`).join(', ')}${unjudgedClean ? ` (${unjudgedClean} of the score-0 widgets have a canvas not judged, so are not known clean)` : ''}.`, '');

  // Worst widgets.
  const worstW = [...all].sort((a, b) => b.w.m.score - a.w.m.score || b.w.words - a.w.words).slice(0, 25);
  L.push('### Worst widgets', '');
  L.push('| Page | Widget | Score | Failures |', '|---|---|---:|---|');
  for (const { page, w } of worstW) L.push(`| ${page} | ${esc(w.id || '#' + w.key)} | ${w.m.score} | ${esc(w.m.failures.map((f) => `${f.rule}: ${f.why}`).join('; '))} |`);
  L.push('');

  // 2. Per page.
  const pageRows = pages.map((p) => {
    const per = Object.fromEntries(RULES.map((r) => [r, p.widgets.filter((w) => w.m.failures.some((f) => f.rule === r)).length]));
    const score = p.widgets.reduce((n, w) => n + w.m.score, 0);
    return { p, per, score, perWidget: p.widgets.length ? score / p.widgets.length : 0 };
  }).sort((a, b) => b.score - a.score || b.perWidget - a.perWidget);
  L.push('## 2. Pages, worst first', '');
  L.push(`| Page | Section | Widgets | Score | Per widget | ${RULES.join(' | ')} |`, `|---|---|---:|---:|---:|${RULES.map(() => '---:').join('|')}|`);
  for (const r of pageRows) L.push(`| ${r.p.page} | ${esc(sectionOf(r.p.page))} | ${r.p.widgets.length} | ${r.score} | ${r.perWidget.toFixed(2)} | ${RULES.map((x) => r.per[x]).join(' | ')} |`);
  L.push('');
  L.push('### Per-widget detail for the 25 worst pages', '');
  for (const r of pageRows.slice(0, 25)) {
    L.push(`#### ${r.p.page} (score ${r.score})`, '');
    L.push('| Widget | Slug | Score | Failures |', '|---|---|---:|---|');
    for (const w of [...r.p.widgets].sort((a, b) => b.m.score - a.m.score)) {
      L.push(`| ${esc(w.id || '#' + w.key)} | ${esc(w.slug || '')} | ${w.m.score} | ${esc(w.m.failures.map((f) => `${f.rule}: ${f.why}`).join('; ') || '—')} |`);
    }
    L.push('');
  }

  // 3. Per section.
  L.push('## 3. Failure rates by section', '');
  L.push(`| Section | Pages | Widgets | Mean score | ${RULES.join(' | ')} |`, `|---|---:|---:|---:|${RULES.map(() => '---:').join('|')}|`);
  const bySec = new Map();
  for (const p of pages) { const s = sectionOf(p.page); if (!bySec.has(s)) bySec.set(s, []); bySec.get(s).push(p); }
  for (const [s, ps] of bySec) {
    const wsx = ps.flatMap((p) => p.widgets);
    const rate = (r) => pct(wsx.filter((w) => w.m.failures.some((f) => f.rule === r)).length, wsx.length);
    L.push(`| ${esc(s)} | ${ps.length} | ${wsx.length} | ${(wsx.reduce((n, w) => n + w.m.score, 0) / (wsx.length || 1)).toFixed(2)} | ${RULES.map(rate).join(' | ')} |`);
  }
  L.push('');

  // 4. What could not be looked at.
  const unseen = all.filter(({ w }) => w.m.notJudged.length);
  if (unseen.length) {
    L.push('## Canvases not judged', '');
    L.push('Canvases whose drawing no check can read: text in a WebGL scene is pixels, and a 2D canvas drawn without the recorder (lib/canvas-recorder.mjs) hides its text draws. Labels on such a figure are checkable only as HTML overlays.', '');
    L.push('| Page | Widget | Canvas | Kind | Size (px) |', '|---|---|---|---|---|');
    for (const { page, w } of unseen) for (const c of w.m.notJudged) L.push(`| ${page} | ${esc(w.id || '#' + w.key)} | ${esc(c.id || '(no id)')} | ${c.kind} | ${c.w}×${c.h} |`);
    L.push('');
  }

  // 5. Trust.
  L.push('## How far to trust this', '');
  for (const [k, v] of TRUST) L.push(`- **${k}.** ${v}`);
  if (meta.sampled) L.push('', meta.sampled);
  L.push('', `Acronym allowlist for W12: ${[...ACRONYM_ALLOWLIST].sort().join(', ')}.`, '');

  const errs = pages.filter((p) => p.errors.length);
  if (errs.length) {
    L.push('## Page errors during the run', '');
    for (const p of errs) L.push(`- ${p.page}: ${esc(p.errors.slice(0, 5).join(' · '))}${p.errors.length > 5 ? ` (+${p.errors.length - 5})` : ''}`);
    L.push('');
  }
  return L.join('\n');
}

function median(xs) { if (!xs.length) return '—'; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
function countBy(xs) { const m = new Map(); for (const x of xs) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'; }
function topCounts(xs, n) { const m = new Map(); for (const x of xs) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => `${k} (${c})`).join(', ') || 'none'; }

// Hand checks of the run at d2c2a669, when this script was written. They
// describe that run's checks; re-measure them after changing a rule.
const SAMPLED = [
  '**Measured agreement (hand checks of the d2c2a669 run).**',
  '',
  '- W5: 70 hits drawn at random were all genuine untypeset maths (0 false positives; with 70 samples the false-positive rate is below about 4% at 95% confidence). All 140 runs matched by a pattern other than sub/superscript were also read: 3 were false (continued-fraction "[2; 2]" taken for a matrix, the Burrows–Wheeler sentinel "$" taken for a TeX delimiter) and those patterns were narrowed, with tests. Every widget figure is named by an aria-label on the `<svg>`/`<canvas>` itself (rendered by `scripts/lib/figure-a11y.mjs`), which a script clearing the SVG’s children cannot remove; the W11 figure count is figures a script creates or renames at runtime without one.',
  '- W1 cue heuristic: of 40 random "no cue" hints, 38 were captions (missed: "multiply …", "tensor …", since added); of 30 random hints with a cue, 29 really said what to do or watch ("the best guess" was read as a cue; fixed). A hint phrased as a question ("which n\'s pass the cutoff?") still counts as no cue.',
  '- W7: 20 random dead controls re-tested with real mouse clicks and a 2 s wait all stayed unchanged. 5 were reset/clear buttons, one of which works after a different state change, so undo-style buttons are no longer scored. Of the other 15, 14 are dead as the rule defines it: 8 "compute"/"check" buttons that redo what the widget already shows, 3 "re-run" buttons that reseed a fixed generator (diffusion-and-score-based-models), 3 N-buttons in modular-curves whose handler reads `dataset.N` from a `data-N` attribute (HTML lowercases it, so every N button is inert); 1 could not be re-tested.',
  '- Screenshots, 15 widgets scored 0 (15 pages): all 15 agree with every rule verdict, though three have 40–60-word hints that explain rather than instruct, one has a 3-letter "ANY" and one a one-word hint "toggle" — all within the thresholds. 15 worst-scoring widgets (15 pages): all 15 show several real, visible failures; the only per-rule disagreement left is the question-phrased hint above.',
  '- Ground truth on galois-representations (before its repair): w-profinite readout untypeset ("G_mathbbQ", "Gal(K/mathbbQ)") — found; w-ssrep and w-grcond readouts 292 and 248 words, 100% and 99% never-changing — found; shouted capitals in both — found; SVG text under 9 px in w-ssrep (8 px) — found; in w-grcond the smallest label is exactly 9.0 px (font-size 9 at scale 1.0, 10 px tall), so it is under 11 px but not under 9 px.',
].join('\n');

async function writeReport(results, meta) {
  const model = await loadContentModel();
  const sectionOf = (slug) => model.sectionOf(slug)?.title || '(none)';
  const md = buildReport(results, { ...meta, sampled: SAMPLED }, sectionOf);
  writeFileSync(join(repoRoot, 'audits/widget-design.md'), md + '\n');
}

// Scored failures saved next to the facts, for readers of the JSON. They are
// recomputed from the facts on every --report-from, never read back.
function annotate(results) {
  for (const p of results) for (const w of p.widgets) w.failures = measure(w).failures;
}

function slugMap() {
  const map = new Map();
  for (const [slug, list] of contentInstancesBySlug()) for (const { topic, params } of list) if (params.widgetId) map.set(`${topic}#${params.widgetId}`, slug);
  return map;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.reportFrom) {
    const parts = args.reportFrom.map((f) => JSON.parse(readFileSync(f, 'utf8')));
    // A page measured in more than one input keeps its last measurement, so a
    // re-run of a few pages can be merged over a full run.
    const byPage = new Map();
    for (const p of parts.flatMap((x) => x.pages)) byPage.set(p.page, p);
    const dropped = parts.reduce((n, x) => n + x.pages.length, 0) - byPage.size;
    if (dropped) console.log(`audit-widget-design: ${dropped} page(s) appear in more than one input; kept the last`);
    const results = [...byPage.values()].sort((a, b) => a.page.localeCompare(b.page));
    const secs = parts.reduce((n, p) => n + p.meta.seconds, 0);
    const meta = { commit: parts[0].meta.commit, runTime: `${(secs / 60).toFixed(1)} min of browser time over ${parts.length} invocation(s) at concurrency ${parts[0].meta.concurrency}`, partial: results.length < topicSlugs().length };
    annotate(results);
    writeFileSync(args.json, JSON.stringify({ meta: { ...meta, seconds: secs, concurrency: parts[0].meta.concurrency }, pages: results }));
    await writeReport(results, meta);
    console.log(`audit-widget-design: merged ${results.length} pages → audits/widget-design.md, ${args.json}`);
    return;
  }

  const served = new Set(servedPages(args.root));
  let slugs = topicSlugs().filter((s) => served.has(`${s}.html`));
  if (args.only) {
    const unknown = args.only.filter((o) => !slugs.includes(o));
    if (unknown.length) { console.error(`audit-widget-design: not a topic page: ${unknown.join(', ')}`); process.exit(2); }
    slugs = slugs.filter((s) => args.only.includes(s));
  }
  if (args.shard) slugs = slugs.filter((_, k) => k % args.shard.n === args.shard.i - 1);
  const slugOf = slugMap();
  const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim();

  const t0 = Date.now();
  const results = [];
  const server = await startStaticServer(args.root);
  try {
    const browser = await chromium.launch();
    try {
      const queue = [...slugs];
      await Promise.all(Array.from({ length: Math.min(args.concurrency, queue.length) }, async () => {
        while (queue.length) {
          const slug = queue.shift();
          const r = await auditPage(browser, server.origin, slug);
          for (const w of r.widgets) w.slug = slugOf.get(`${slug}#${w.id}`) || (w.id ? 'inline' : '');
          results.push(r);
          console.log(`${String(results.length).padStart(3)}/${slugs.length} ${slug}: ${r.widgets.length} widgets, ${(r.ms / 1000).toFixed(1)} s${r.errors.length ? `, ${r.errors.length} error(s)` : ''}`);
        }
      }));
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
  results.sort((a, b) => a.page.localeCompare(b.page));
  const seconds = (Date.now() - t0) / 1000;
  const meta = { commit, seconds, concurrency: args.concurrency, shard: args.shard, runTime: `${(seconds / 60).toFixed(1)} min at concurrency ${args.concurrency}`, partial: !!(args.only || args.shard) };
  annotate(results);
  writeFileSync(args.json, JSON.stringify({ meta, pages: results }));
  if (!args.shard) await writeReport(results, meta);
  console.log(`audit-widget-design: ${results.reduce((n, p) => n + p.widgets.length, 0)} widgets on ${results.length} pages in ${seconds.toFixed(0)} s → ${args.json}${args.shard ? ' (shard: merge with --report-from)' : ', audits/widget-design.md'}`);
}

function topicSlugs() {
  return readdirSync(join(repoRoot, 'content')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
}

await main();
