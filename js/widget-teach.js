// ABOUTME: Teaching-pattern parts a widget script composes: commit-then-reveal, build-to-a-target,
// ABOUTME: find-the-boundary and contrasting cases (window.MVTeach); styles in css/widget-teach.css.
//
// Each part owns only the pattern's panel (question, goals, verdict); the
// widget keeps its own figure and its own mathematics. The author supplies
// the computation — the answer to a prediction, the check of a target, the
// property at a boundary — as a function of the figure's current state, so
// a verdict is always computed from what the reader built, never compared
// with a stored answer when the condition can be checked.
//
//   MVTeach.commit(host, opts)    reader commits (option, value, or a figure
//                                 gesture) before the outcome is shown
//   MVTeach.targets(host, opts)   graded goals checked against the reader's
//                                 construction; any goal can be called
//                                 impossible, which is itself a judgement
//   MVTeach.boundary(host, opts)  live property indicator that records where
//                                 the property broke and what broke it
//   MVTeach.contrast(host, opts)  two or three panes drawn by one function
//                                 from one control, differences marked
//   MVTeach.choices(host, opts)   the option buttons commit uses; also used by
//                                 MVProofScrubber's `ask` steps (faded worked
//                                 examples)
//   MVTeach.publish(node, kind, outcome, n?)
//                                 dispatch an `mv:outcome` event for the
//                                 widget around `node`
//
// Invariants:
//  - No scoring and no counters: nothing is stored beyond the page session.
//    What the reader did (a prediction revealed, a goal met) is published as
//    an `mv:outcome` event for whoever listens: widgets/README.md § "Outcome
//    events". MVTeach.publish is shared with the proof scrubber's asked steps.
//  - A reader can always see the answer without committing ("just show me"),
//    but the default path asks first.
//  - Verdicts come from the author's check/answer functions, evaluated at the
//    moment they are shown; this file never decides mathematics.
//  - Every control is a real <button> (keyboard and touch for free); status
//    lines are aria-live so a screen reader hears the verdict.
//
// Full reference: widgets/README.md § "Teaching patterns".

(function(global){
  'use strict';

  function el(tag, cls, html){
    const e = document.createElement(tag);
    if(cls) e.className = cls;
    if(html != null) setHTML(e, html);
    return e;
  }
  function button(cls, html, onClick){
    const b = el('button', cls, html);
    b.type = 'button';
    if(onClick) b.addEventListener('click', onClick);
    return b;
  }
  // Typeset with the page's KaTeX setup when page-helpers.js is present; the
  // first render runs before KaTeX loads and the template's page-wide pass
  // typesets it then (see setMathHTML in js/page-helpers.js).
  // A full stop or comma after a short formula stays on the formula's line.
  function setHTML(node, html){
    if(!html.includes('$$')) html = html.replace(/\$([^$]+)\$[.,;:!?)]+/g, (all, tex) =>
      tex.replace(/\\[a-z]+/gi, 'x').replace(/[{}\\\s]/g, '').length <= 20 ? '<span class="math-end">' + all + '</span>' : all);
    if(typeof global.setMathHTML === 'function') global.setMathHTML(node, html);
    else node.innerHTML = html;
  }
  function resolveHost(host){
    const h = typeof host === 'string' ? document.querySelector(host) : host;
    if(!h) throw new Error('MVTeach: no host element ' + host);
    return h;
  }
  // Dispatched from the pattern's panel and bubbling, named by the enclosing
  // widget's id (`n` numbers a goal or a step inside it). On the static site
  // nothing listens; a listener that throws is reported by the browser and
  // does not interrupt the widget.
  function publish(node, kind, outcome, n){
    const w = node.closest('.widget[id]');
    const widget = w ? w.id : null;
    const item = widget && n ? widget + '#' + n : widget;
    node.dispatchEvent(new CustomEvent('mv:outcome', { bubbles: true, detail: { kind, widget, item, outcome } }));
  }
  function call(fn, ...args){ return typeof fn === 'function' ? fn(...args) : fn; }
  // A check returns true when the condition holds, otherwise a string naming
  // what is still wrong. Anything else (false, undefined) is a bug in the
  // check, reported as such rather than silently read as "fails".
  function verdict(result){
    if(result === true) return { ok: true, msg: '' };
    if(typeof result === 'string' && result) return { ok: false, msg: result };
    throw new Error('MVTeach: a check must return true or a non-empty string, got ' + JSON.stringify(result));
  }

  // ---------------------------------------------------------------------
  // choices: a row of option buttons, one pick, then marked against the
  // answer. Returns { pick(i), mark(answerIndex), clear(), get picked }.
  // ---------------------------------------------------------------------
  function choices(host, opts){
    host = resolveHost(host);
    const wrap = el('div', 'mv-choices');
    wrap.setAttribute('role', 'radiogroup');
    if(opts.label) wrap.setAttribute('aria-label', opts.label);
    let picked = -1, locked = false;
    const btns = opts.options.map((label, i) => {
      const b = button('mv-choice', '', () => { if(!locked) pick(i); });
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      const body = el('span', 'mv-choice-body', label);
      const tag = el('span', 'mv-choice-tag');
      b.append(body, tag);
      wrap.appendChild(b);
      return b;
    });
    host.appendChild(wrap);
    // `quiet` restores a previous pick on a rebuilt row without re-firing
    // onPick (callers that re-render from onPick would otherwise loop).
    function pick(i, quiet){
      picked = i;
      btns.forEach((b, k) => {
        b.classList.toggle('is-picked', k === i);
        b.setAttribute('aria-checked', k === i ? 'true' : 'false');
      });
      if(opts.onPick && !quiet) opts.onPick(i);
    }
    // After the reveal: the reader's pick and the right option are labelled
    // in words as well as colour, so the marking survives any theme.
    function mark(answer){
      locked = true;
      wrap.classList.add('is-marked');
      btns.forEach((b, k) => {
        b.disabled = k !== picked && k !== answer;
        b.classList.toggle('is-answer', k === answer);
        b.classList.toggle('is-wrong', k === picked && k !== answer);
        const tag = b.querySelector('.mv-choice-tag');
        tag.textContent = k === answer ? (k === picked ? '✓ your pick' : '✓ answer')
          : (k === picked ? '✗ your pick' : '');
      });
    }
    function clear(){
      locked = false; picked = -1;
      wrap.classList.remove('is-marked');
      btns.forEach(b => {
        b.disabled = false;
        b.classList.remove('is-picked', 'is-answer', 'is-wrong');
        b.setAttribute('aria-checked', 'false');
        b.querySelector('.mv-choice-tag').textContent = '';
      });
    }
    return { pick, mark, clear, get picked(){ return picked; }, el: wrap };
  }

  // ---------------------------------------------------------------------
  // commit: ask, let the reader commit, then reveal against the commitment.
  // opts: prompt, options? [{value,label}], commitHint?, hintLast? (the hint
  // under the verdict, so the verdict sits near a figure above the panel), answer() (computed
  // from the figure when revealed), same?(a,b), explain(answer, committed)
  // -> one sentence, onReveal(answer, committed), onHide(), describe?(value)
  // -> html for a figure-made commitment.
  // ---------------------------------------------------------------------
  function commit(host, opts){
    host = resolveHost(host);
    const same = opts.same || ((a, b) => a === b);
    const box = el('div', 'mv-commit');
    box.dataset.state = 'asking';
    const q = el('div', 'mv-commit-q', opts.prompt);
    box.appendChild(q);
    let committed = null, hasCommit = false, revealed = false, ch = null;
    if(Array.isArray(opts.options)){
      ch = choices(box, {
        label: opts.label || 'your prediction',
        options: opts.options.map(o => o.label),
        onPick: (i) => setCommit(opts.options[i].value),
      });
    }
    const hint = !ch && opts.commitHint ? el('div', 'mv-commit-hint', opts.commitHint) : null;
    if(hint && !opts.hintLast) box.appendChild(hint);
    const acts = el('div', 'mv-commit-acts');
    const revealBtn = button('mv-commit-reveal', opts.revealLabel || 'check my prediction', () => reveal());
    const skipBtn = button('mv-linkbtn', opts.skipLabel || 'just show me', () => reveal());
    const againBtn = button('mv-linkbtn mv-commit-again', opts.againLabel || 'ask again', () => reset());
    acts.append(revealBtn, skipBtn, againBtn);
    box.appendChild(acts);
    const out = el('div', 'mv-commit-out');
    out.setAttribute('aria-live', 'polite');
    box.appendChild(out);
    if(hint && opts.hintLast) box.appendChild(hint);
    host.appendChild(box);

    function sync(){
      const from = document.activeElement;
      box.dataset.state = revealed ? 'revealed' : (hasCommit ? 'committed' : 'asking');
      revealBtn.disabled = !hasCommit || revealed;
      revealBtn.hidden = revealed;
      skipBtn.hidden = revealed || hasCommit;
      againBtn.hidden = !revealed;
      // Hiding the focused button would drop the reader's place on the page.
      if((from === revealBtn || from === skipBtn || from === againBtn) && from.hidden) (revealed ? againBtn : hasCommit ? revealBtn : skipBtn).focus({ preventScroll: true });
    }
    function setCommit(v){
      if(revealed) return;
      committed = v; hasCommit = v !== null && v !== undefined;
      if(!ch && opts.describe) setHTML(out, hasCommit ? opts.describe(v) : '');
      sync();
      if(opts.onCommit) opts.onCommit(v);
    }
    function reveal(){
      if(revealed) return;
      revealed = true;
      const answer = opts.answer();
      let lead = '', outcome = 'shown';
      if(hasCommit){
        const right = same(answer, committed);
        outcome = right ? 'correct' : 'wrong';
        lead = right ? '<strong>Your prediction holds.</strong> ' : '<strong>Not what you predicted.</strong> ';
        box.classList.toggle('is-right', right);
        box.classList.toggle('is-wrong', !right);
      }
      if(ch){
        const ai = opts.options.findIndex(o => same(answer, o.value));
        ch.mark(ai);
      }
      setHTML(out, lead + (call(opts.explain, answer, hasCommit ? committed : null) || ''));
      sync();
      publish(box, 'prediction', outcome);
      if(opts.onReveal) opts.onReveal(answer, hasCommit ? committed : null);
    }
    function reset(){
      const inside = box.contains(document.activeElement);
      revealed = false; hasCommit = false; committed = null;
      box.classList.remove('is-right', 'is-wrong');
      if(ch) ch.clear();
      setHTML(out, '');
      sync();
      if(opts.onHide) opts.onHide();
      // A widget may put a new panel in this one's place: the reader's place moves there.
      if(inside && !box.isConnected) host.querySelector('.mv-commit button:not([hidden]):not(:disabled)')?.focus({ preventScroll: true });
    }
    function setPrompt(html){ setHTML(q, html); }
    sync();
    return {
      commit: setCommit, reveal, reset, setPrompt,
      get revealed(){ return revealed; },
      get committed(){ return hasCommit ? committed : null; },
      el: box,
    };
  }

  // ---------------------------------------------------------------------
  // targets: graded goals. opts: targets [{goal, check(state) -> true|why-not,
  // impossible?, why (html shown on success or when impossibility is
  // conceded), hint? (shown if the reader calls a possible goal impossible),
  // setup?()}], state() -> the reader's construction, onSelect?(i, target).
  // ---------------------------------------------------------------------
  function targets(host, opts){
    host = resolveHost(host);
    const list = opts.targets;
    const box = el('div', 'mv-targets');
    const tabs = el('div', 'mv-targets-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'goals');
    const done = list.map(() => false);
    const tabBtns = list.map((t, i) => {
      const b = button('mv-target-tab', 'goal ' + (i + 1), () => select(i));
      tabs.appendChild(b);
      return b;
    });
    const goal = el('div', 'mv-targets-goal');
    const status = el('div', 'mv-targets-status');
    status.setAttribute('aria-live', 'polite');
    const acts = el('div', 'mv-targets-acts');
    const impBtn = button('mv-linkbtn', opts.impossibleLabel || 'I think this is impossible', () => concede());
    const nextBtn = button('mv-targets-next', 'next goal →', () => select(Math.min(list.length - 1, index + 1)));
    acts.append(impBtn, nextBtn);
    box.append(tabs, goal, status, acts);
    host.appendChild(box);
    let index = 0, conceded = false;

    function render(v){
      const t = list[index], from = document.activeElement;
      tabBtns.forEach((b, k) => {
        b.classList.toggle('active', k === index);
        b.setAttribute('aria-pressed', k === index ? 'true' : 'false');
        b.classList.toggle('is-done', done[k]);
        b.textContent = (done[k] ? '✓ ' : '') + 'goal ' + (k + 1);
      });
      box.dataset.state = v.ok ? 'met' : (conceded ? 'conceded' : 'open');
      if(v.ok){
        setHTML(status, '<strong>Done.</strong> ' + (t.why || ''));
      } else if(conceded && t.impossible){
        setHTML(status, '<strong>Right: it cannot be done.</strong> ' + (t.why || ''));
      } else if(conceded){
        setHTML(status, '<strong>It can be done.</strong> ' + (t.hint || 'Keep going.') + ' <span class="mv-targets-now">Now: ' + v.msg + '</span>');
      } else {
        setHTML(status, '<span class="mv-targets-now">Not yet: ' + v.msg + '</span>');
      }
      impBtn.hidden = v.ok || conceded;
      nextBtn.hidden = !(v.ok || (conceded && t.impossible)) || index === list.length - 1;
      // Hiding the focused button would drop the reader's place on the page.
      if((from === impBtn || from === nextBtn) && from.hidden) [nextBtn, impBtn, tabBtns[index]].find(b => !b.hidden).focus({ preventScroll: true });
    }
    function update(){
      const t = list[index];
      const v = verdict(t.check(opts.state()));
      const wasDone = done[index];
      // An impossible goal can never be met; if its check says otherwise the
      // check (or the claim of impossibility) is wrong, so say so loudly.
      if(v.ok && t.impossible) throw new Error('MVTeach.targets: goal ' + (index + 1) + ' is marked impossible but its check passed');
      if(v.ok) done[index] = true;
      if(conceded && t.impossible) done[index] = true;
      render(v);
      // A goal rightly called impossible is done too: that judgement is the goal.
      if(done[index] && !wasDone) publish(box, 'goal', 'met', index + 1);
      return v;
    }
    function select(i){
      index = i; conceded = false;
      setHTML(goal, '<span class="mv-targets-label">Goal ' + (i + 1) + ' of ' + list.length + '.</span> ' + list[i].goal);
      if(list[i].setup) list[i].setup();
      // onSelect runs after the new goal's check, so a figure redrawn there
      // shows that check's marks rather than the previous goal's.
      const v = update();
      if(opts.onSelect) opts.onSelect(i, list[i]);
      return v;
    }
    function concede(){ conceded = true; update(); }
    select(0);
    return {
      update, select, concede,
      get index(){ return index; },
      get done(){ return done.slice(); },
      el: box,
    };
  }

  // ---------------------------------------------------------------------
  // boundary: a property indicator for find-the-boundary widgets.
  // opts: label (html: the property), check(state) -> true|what-broke,
  // value(state) -> number (the control being pushed), format?(v).
  // update() returns { ok, msg, value, lastGood, firstBad }; the widget
  // draws the break in its figure from those.
  // ---------------------------------------------------------------------
  function boundary(host, opts){
    host = resolveHost(host);
    const fmt = opts.format || (v => String(v));
    const box = el('div', 'mv-boundary');
    const pill = el('span', 'mv-boundary-pill');
    const msg = el('span', 'mv-boundary-msg');
    msg.setAttribute('aria-live', 'polite');
    box.append(pill, msg);
    host.appendChild(box);
    // A crossing is recorded only on the step from holding to failing, so
    // pushing further past the edge does not move the mark.
    let lastGood = null, lastBefore = null, firstBad = null, lastWhy = '', wasOk = null;
    function update(){
      const s = opts.state();
      const v = verdict(opts.check(s));
      const x = opts.value(s);
      if(v.ok){ lastGood = x; }
      else if(wasOk === true){ lastBefore = lastGood; firstBad = x; lastWhy = v.msg; }
      wasOk = v.ok;
      box.dataset.state = v.ok ? 'holds' : 'fails';
      setHTML(pill, (v.ok ? '✓ ' : '✗ ') + opts.label + (v.ok ? ' holds' : ' fails'));
      // While failing, say what broke; once back inside, keep the last
      // crossing on show so the reader can see where the edge was.
      let m = v.msg;
      if(v.ok && firstBad !== null){
        m = '<span class="mv-boundary-mark">Broke between ' + fmt(lastBefore) + ' and ' + fmt(firstBad) + ': ' + lastWhy + '</span>';
      }
      setHTML(msg, m);
      return { ok: v.ok, msg: v.msg, value: x, lastGood: lastBefore, firstBad };
    }
    function reset(){ lastGood = null; lastBefore = null; firstBad = null; lastWhy = ''; wasOk = null; return update(); }
    return { update, reset, get lastGood(){ return lastBefore; }, get firstBad(){ return firstBad; }, el: box };
  }

  // ---------------------------------------------------------------------
  // contrast: side-by-side panes drawn by one function.
  // opts: cases [{label, ...}], viewBox, draw(svg, case, i), caption?(case, i)
  // -> html state line, title?(case, i) -> SVG <title>. redraw() repaints
  // every pane; the widget calls it from its single control.
  // ---------------------------------------------------------------------
  const SVGNS = 'http://www.w3.org/2000/svg';
  function contrast(host, opts){
    host = resolveHost(host);
    const grid = el('div', 'mv-contrast');
    grid.style.setProperty('--mv-panes', String(opts.cases.length));
    const panes = opts.cases.map((c, i) => {
      const pane = el('figure', 'mv-contrast-pane');
      const head = el('figcaption', 'mv-contrast-label', c.label);
      const svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('viewBox', opts.viewBox);
      const t = document.createElementNS(SVGNS, 'title');
      svg.appendChild(t);
      const g = document.createElementNS(SVGNS, 'g');
      svg.appendChild(g);
      const cap = el('div', 'mv-contrast-cap');
      pane.append(head, svg, cap);
      grid.appendChild(pane);
      return { svg, g, t, cap };
    });
    host.appendChild(grid);
    // Draw into a <g> so the pane's <title> (its text alternative) survives
    // every redraw.
    function redraw(){
      opts.cases.forEach((c, i) => {
        const p = panes[i];
        while(p.g.firstChild) p.g.removeChild(p.g.firstChild);
        opts.draw(p.g, c, i);
        p.t.textContent = opts.title ? opts.title(c, i) : (c.label || '').replace(/\$/g, '');
        if(opts.caption) setHTML(p.cap, opts.caption(c, i));
      });
    }
    redraw();
    return { redraw, panes, el: grid };
  }

  global.MVTeach = { commit, targets, boundary, contrast, choices, verdict, publish };
})(typeof window !== 'undefined' ? window : globalThis);
