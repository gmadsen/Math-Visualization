// Proof-scrubber widget. Walks the learner through an ordered list of proof
// steps using a slider (0…N-1) and play/pause. The caller supplies the step
// array; each step has { title, body, render?(svg, state) }. The widget
// renders a piece of chrome, a scrubber bar, an SVG (only if at least one
// step has a render callback), and a readout showing the current step's
// title + body.
//
// Usage (called from a topic page):
//
//   MVProofScrubber.init('#w-unsolvability', {
//     steps: [
//       { title: 'Set up', body: 'We have $f \\in \\mathbb{Q}[x]$...',
//         render(svg, state){ ... } },
//       { title: 'Splitting field', body: '...' , render(svg, state){ ... } },
//       ...
//     ],
//     // optional:
//     title: 'Why the general quintic has no radical formula',
//     hint: 'drag the slider or click a step',
//     autoplayMs: 2200,   // dwell time on each step during play; default 2000
//     viewBox: '0 0 320 160'   // default SVG viewBox
//   });
//
// Faded worked example: a step may carry `ask: { prompt, options: [html…],
// answer: <index>, why: html }`. On reaching an unanswered asked step the
// reader sees its title and the prompt, with the diagram still showing the
// previous step; the step's body and diagram stay withheld until they pick
// an option (or choose "just show me"), and the slider, chips and play cannot
// move past it. Ask only on later steps so the support fades as the proof
// goes on. The option buttons come from MVTeach.choices (js/widget-teach.js),
// which the page loads because the renderer names MVTeach when any step asks.
// Play stops on arriving at an unanswered question or the last step, and only
// the reader starts it again, so an answer's reasons stay up as long as they
// want them. Answering moves focus to the feedback (the buttons that had it are
// rebuilt), and "next step" follows it in the tab order.
// The answer is published as a `prediction` outcome event for the step
// (MVTeach.publish; widgets/README.md § "Outcome events").
//
// The container must exist before init() runs. After init, the widget's DOM
// is built inside it; re-initializing the same element replaces the content.
//
// Katex: after the readout updates we call window.renderMathInElement on
// just the readout (if KaTeX's auto-render is present), so $...$ inside
// body / title is typeset.
//
// Dependencies: none. Plain SVG + DOM. The widget uses the same palette
// tokens (var(--yellow), var(--mute), etc.) as the rest of the notebook.

(function(global){
  let askCount = 0; // numbers the asked steps' feedback ids on the page
  const SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs){
    const e = document.createElementNS(SVGNS, tag);
    if(attrs) for(const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function el(tag, attrs, children){
    const e = document.createElement(tag);
    if(attrs) for(const k in attrs){
      if(k === 'class') e.className = attrs[k];
      else if(k === 'style') e.setAttribute('style', attrs[k]);
      else if(k.startsWith('data-') || k === 'type' || k === 'min' || k === 'max' ||
              k === 'step' || k === 'value' || k === 'aria-label' || k === 'role')
        e.setAttribute(k, attrs[k]);
      else e[k] = attrs[k];
    }
    if(children){
      for(const c of children){
        if(c == null) continue;
        e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      }
    }
    return e;
  }

  // Mirrors the macro set installed by topic-page <head> blocks (see
  // AGENTS.md "House conventions"). Without these, \Spec / \Gal / \Hom etc.
  // are unknown to KaTeX inside scrubber-rendered nodes since the page-level
  // renderMathInElement call has already finished.
  var SCRUBBER_MACROS = {
    '\\Spec': '\\operatorname{Spec}',
    '\\Gal':  '\\operatorname{Gal}',
    '\\Hom':  '\\operatorname{Hom}',
    '\\hom':  '\\operatorname{hom}',
    '\\tr':   '\\operatorname{tr}',
    '\\ad':   '\\operatorname{ad}',
    '\\ind':  '\\operatorname{ind}',
    '\\GL':   '\\operatorname{GL}',
    '\\SL':   '\\operatorname{SL}',
    '\\Frob': '\\operatorname{Frob}',
    '\\Sha':  '\\text{Ш}'
  };

  function typesetMath(node){
    if(global.renderMathInElement){
      try {
        global.renderMathInElement(node, {
          delimiters: [
            {left:'$$', right:'$$', display:true},
            {left:'$',  right:'$',  display:false},
            {left:'\\(', right:'\\)', display:false},
            {left:'\\[', right:'\\]', display:true}
          ],
          throwOnError: false,
          macros: Object.assign({}, SCRUBBER_MACROS, global.MVKatexMacros)
        });
      } catch(err){
        // throwOnError:false neutralizes the narrow KaTeX-parse threat, so
        // anything reaching this catch is a different failure class —
        // detached node, library load race, malformed macros — none of
        // which the user can recover from. Surface to devtools rather
        // than swallowing.
        if(global.console && global.console.warn){
          global.console.warn('widget-proof-scrubber: typesetMath failed', err);
        }
      }
    }
  }

  function init(selector, opts){
    const root = typeof selector === 'string'
      ? document.querySelector(selector)
      : selector;
    if(!root){
      console.warn('[MVProofScrubber] no host for', selector);
      return null;
    }
    if(!opts || !Array.isArray(opts.steps) || !opts.steps.length){
      root.textContent = 'proof-scrubber: no steps';
      console.warn('[MVProofScrubber] no steps in opts');
      return null;
    }

    const steps = opts.steps;
    const N = steps.length;
    const hasAnyRender = steps.some(
      s => typeof s.render === 'function' || typeof s.svgInner === 'string'
    );
    const autoplayMs = Math.max(400, opts.autoplayMs || 2000);
    const viewBox = opts.viewBox || '0 0 320 160';
    const title = opts.title || 'Proof scrubber';
    const hint  = opts.hint  || 'drag the slider or click a step';

    // Build chrome.
    root.classList.add('widget');
    root.innerHTML = '';

    const hdTtl = el('span', {class:'ttl'}, [title]);
    const hdHint = el('span', {class:'hint'}, [hint]);
    const hd = el('div', {class:'hd'}, [hdTtl, hdHint]);
    root.appendChild(hd);

    // Step chips: clickable dots labelled 1..N with title on hover.
    const chipsWrap = el('div', {
      class: 'ps-chips',
      style: 'display:flex;gap:.35rem;flex-wrap:wrap;margin:.2rem 0 .55rem'
    });
    const chipEls = [];
    for(let i = 0; i < N; i++){
      const chip = el('button', {
        type: 'button',
        class: 'ps-chip',
        'aria-label': `Step ${i+1}: ${steps[i].title || ''}`,
        style: [
          'background:var(--panel2)',
          'color:var(--mute)',
          'border:1px solid var(--line)',
          'border-radius:999px',
          'padding:.15rem .55rem',
          'font:inherit',
          'font-size:.82rem',
          'cursor:pointer',
          'line-height:1.2'
        ].join(';')
      }, [String(i+1)]);
      chip.dataset.step = String(i);
      chipsWrap.appendChild(chip);
      chipEls.push(chip);
    }
    root.appendChild(chipsWrap);

    // Scrubber bar: slider + play/pause + counter.
    const slider = el('input', {
      type: 'range',
      min: '0',
      max: String(N-1),
      step: '1',
      value: '0',
      'aria-label': 'Proof step',
      style: 'flex:1;max-width:none;accent-color:var(--yellow)'
    });
    const playBtn = el('button', {
      type: 'button',
      class: 'ps-play',
      'aria-label': 'Play',
      style: 'min-width:4.5rem'
    }, ['▶ play']);
    const counter = el('span', {
      class: 'ps-counter small',
      style: 'color:var(--mute);font-family:ui-monospace,monospace;white-space:nowrap'
    }, ['1 / ' + N]);
    const controls = el('div', {
      class: 'row',
      style: 'display:flex;gap:.6rem;align-items:center;margin:.1rem 0 .7rem'
    }, [playBtn, slider, counter]);
    root.appendChild(controls);

    // Optional SVG diagram area.
    let svg = null;
    if(hasAnyRender){
      svg = svgEl('svg', {
        viewBox,
        'aria-label': 'proof-step diagram',
        style: 'width:100%;max-width:520px;margin:0 auto .6rem;display:block'
      });
      const svgTitle = svgEl('title');
      svgTitle.textContent = 'Proof step diagram';
      svg.appendChild(svgTitle);
      root.appendChild(svg);
    }

    // Readout (title + body).
    const readTtl = el('div', {
      class: 'ps-step-title',
      tabIndex: -1,
      style: [
        'color:var(--yellow)',
        'font-weight:600',
        'margin-bottom:.35rem',
        'font-size:.98rem'
      ].join(';')
    });
    const readBody = el('div', {
      class: 'ps-step-body',
      style: 'color:var(--ink);line-height:1.55'
    });
    const readout = el('div', {
      class: 'readout ps-readout',
      style: 'padding:.75rem .9rem;font-family:inherit;font-size:.95rem;white-space:normal;min-height:5em'
    }, [readTtl, readBody]);
    root.appendChild(readout);

    // State. `answered[i]` is true once an asked step has been answered or
    // shown; `reach` is the furthest step the reader may visit.
    const state = { step: 0, playing: false, timer: null };
    const answered = steps.map(s => !s.ask);
    const picks = steps.map(() => -1);
    function reach(){
      const k = answered.indexOf(false);
      return k < 0 ? N - 1 : k;
    }
    // The question lives below the readout, not in it: the readout states
    // the step, the question box holds the choices and, once answered, why.
    // Only a scrubber with asked steps gets the box, so plain ones are unchanged.
    const askBox = el('div', { class: 'ps-ask' });
    if(steps.some(s => s.ask)) root.appendChild(askBox);

    // Focus for a control that is about to go: `node` takes it, and `show`
    // is scrolled into view only as far as needed.
    function moveFocus(node, show){
      node.focus({ preventScroll: true });
      if(show.scrollIntoView) show.scrollIntoView({ block: 'nearest' });
    }
    function settleAnswer(i, outcome){
      answered[i] = true;
      global.MVTeach.publish(askBox, 'prediction', outcome, i + 1);
      update();
      const fb = askBox.querySelector('.ps-feedback');
      moveFocus(fb, fb);
    }
    // The verdict, the reasons and the way on. As a focus target it is named
    // by the verdict and described by the right option and the reasons.
    function addFeedback(i, choicesEl){
      const ask = steps[i].ask;
      const id = 'ps-fb-' + (++askCount);
      const right = picks[i] === ask.answer;
      const fb = el('div', { class: 'ps-feedback', role: 'group', tabIndex: -1 });
      fb.appendChild(el('strong', { class: 'ps-verdict', id: id + '-v' },
        [right ? 'Right.' : picks[i] >= 0 ? 'Not that one.' : 'Here is the answer.']));
      fb.setAttribute('aria-labelledby', id + '-v');
      fb.dataset.outcome = right ? 'correct' : picks[i] >= 0 ? 'wrong' : 'shown';
      const described = [];
      const opts = choicesEl.querySelectorAll('.mv-choice');
      // Settled options do nothing, so the tab order skips them.
      opts.forEach(b => { b.tabIndex = -1; });
      if(!right){ opts[ask.answer].id = id + '-a'; described.push(id + '-a'); }
      if(ask.why){
        const why = el('p', { class: 'ps-why', id: id + '-w' });
        why.innerHTML = ask.why;
        fb.appendChild(why);
        described.push(id + '-w');
      }
      if(described.length) fb.setAttribute('aria-describedby', described.join(' '));
      askBox.appendChild(fb);
      if(i < N-1){
        const next = el('button', { type: 'button', class: 'mv-linkbtn ps-next' }, ['next step →']);
        next.addEventListener('click', () => {
          stopPlay();
          setStep(i + 1);
          moveFocus(readTtl, readout);
        });
        askBox.appendChild(next);
      }
    }

    function update(){
      const i = state.step;
      slider.value = String(i);
      counter.textContent = (i+1) + ' / ' + N;
      // chip styles
      chipEls.forEach((c, k) => {
        if(k === i){
          c.style.background = 'var(--yellow)';
          c.style.color = 'var(--on-accent)';
          c.style.borderColor = 'var(--yellow)';
        } else if(k < i){
          c.style.background = 'var(--panel2)';
          c.style.color = 'var(--ink)';
          c.style.borderColor = 'color-mix(in srgb, var(--yellow) 35%, var(--line))';
        } else {
          c.style.background = 'var(--panel2)';
          c.style.color = 'var(--mute)';
          c.style.borderColor = 'var(--line)';
        }
      });
      const s = steps[i];
      const withheld = !answered[i];
      const r = reach();
      chipEls.forEach((c, k) => {
        c.disabled = k > r;
        if(steps[k].ask && !answered[k]) c.textContent = (k+1) + '?';
        else c.textContent = String(k+1);
      });
      readTtl.textContent = (i+1) + '. ' + (s.title || '');
      readBody.innerHTML = withheld ? '' : (s.body || '');
      askBox.innerHTML = '';
      if(s.ask && global.MVTeach){
        const q = el('div', { class: 'ps-ask-q', tabIndex: -1 });
        q.innerHTML = s.ask.prompt;
        askBox.appendChild(q);
        const ch = global.MVTeach.choices(askBox, {
          label: 'next step',
          options: s.ask.options,
          onPick: (k) => {
            picks[i] = k;
            settleAnswer(i, k === s.ask.answer ? 'correct' : 'wrong');
          }
        });
        if(answered[i]){
          if(picks[i] >= 0) ch.pick(picks[i], true);
          ch.mark(s.ask.answer);
          addFeedback(i, ch.el);
        } else {
          const show = el('button', { type: 'button', class: 'mv-linkbtn' }, ['just show me']);
          show.addEventListener('click', () => settleAnswer(i, 'shown'));
          askBox.appendChild(show);
        }
      }
      typesetMath(readout);
      typesetMath(askBox);
      syncPlay();
      // While a step is withheld the diagram shows the step before it.
      const drawStep = withheld ? Math.max(0, i - 1) : i;
      if(svg){
        // wipe the svg between renders; keep the <title>.
        while(svg.firstChild) svg.removeChild(svg.firstChild);
        const svgTitle = svgEl('title');
        const ds = steps[drawStep];
        svgTitle.textContent = 'Proof step ' + (drawStep+1) + ': ' + (ds.title || '');
        svg.appendChild(svgTitle);
        if(withheld && i === 0){
          // an asked first step has no earlier diagram to show
        } else if(typeof ds.render === 'function'){
          try { ds.render(svg, { step: drawStep, N, state }); }
          catch(err){
            // surface in dev console but don't break the widget
            if(global.console && global.console.error)
              global.console.error('proof-scrubber render step', i, err);
          }
        } else if(typeof ds.svgInner === 'string'){
          // Declarative form: append the raw SVG fragment after the <title>.
          // Parse via a wrapper <svg> so namespacing is preserved without
          // forcing the caller to write xmlns on every element.
          const tmp = document.createElementNS(SVGNS, 'svg');
          tmp.innerHTML = ds.svgInner;
          while(tmp.firstChild) svg.appendChild(tmp.firstChild);
        }
      }
    }

    function setStep(i){
      i = Math.max(0, Math.min(reach(), i|0));
      state.step = i;
      // Stop on arrival, not at the next tick: by then a quick answer would
      // have opened the way on, and play would run past its reasons.
      const arrived = state.playing && i >= reach();
      const onPlay = document.activeElement === playBtn;
      if(arrived) stopPlay();
      update();
      // Play is now disabled if this is a question; hand its focus on.
      if(arrived && onPlay && playBtn.disabled) moveFocus(askBox.querySelector('.ps-ask-q') || readTtl, askBox);
    }

    // Stopped at the furthest step the reader may visit (an unanswered
    // question ahead), play has nowhere to go; at the last step it restarts.
    function syncPlay(){
      const r = reach();
      playBtn.disabled = !state.playing && state.step >= r && r < N-1;
    }
    function stopPlay(){
      state.playing = false;
      playBtn.textContent = '▶ play';
      playBtn.setAttribute('aria-label', 'Play');
      playBtn.classList.remove('active');
      if(state.timer){ clearTimeout(state.timer); state.timer = null; }
      syncPlay();
    }
    function tick(){
      if(!state.playing) return;
      setStep(state.step + 1);
      if(state.playing) state.timer = setTimeout(tick, autoplayMs);
    }
    function startPlay(){
      stopPlay();
      if(state.step >= N-1) setStep(0);
      if(state.step >= reach()) return; // an unanswered question, or a one-step proof
      state.playing = true;
      playBtn.textContent = '❚❚ pause';
      playBtn.setAttribute('aria-label', 'Pause');
      playBtn.classList.add('active');
      state.timer = setTimeout(tick, autoplayMs);
    }

    // Wire events.
    slider.addEventListener('input', () => {
      stopPlay();
      setStep(parseInt(slider.value, 10));
    });
    chipsWrap.addEventListener('click', e => {
      const t = e.target.closest('.ps-chip');
      if(!t) return;
      stopPlay();
      setStep(parseInt(t.dataset.step, 10));
    });
    playBtn.addEventListener('click', () => {
      if(state.playing) stopPlay(); else startPlay();
    });

    update();

    return {
      setStep,
      stop: stopPlay,
      play: startPlay,
      get step(){ return state.step; }
    };
  }

  global.MVProofScrubber = { init };
})(typeof window !== 'undefined' ? window : globalThis);
