// ABOUTME: The lineages of the history page: one row per mathematician in time order, joined by arcs from each to the
// ABOUTME: people who took the idea further; choosing a row lights everyone it came from and everyone it reached.
(function(){
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  function init(root, data){
    const { year } = window.MVHistoryStage;
    const tabs = root.querySelector('.hx-tabs'), rows = root.querySelector('.hx-people'), arcs = root.querySelector('.hx-arcs'), note = root.querySelector('.hx-lineage-note');
    const people = new Map(data.people.map(p => [p.id, p])), eras = new Map(data.eras.map(e => [e.id, e]));
    const done = window.MVProgress && window.__MVConcepts ? window.MVProgress.masteredSet('v1') : null;
    let line = null, nodes = [], held = null;

    function mastered(href){
      const t = done && window.__MVConcepts.topics[href.replace(/^\.\//, '').replace(/\.html.*$/, '')];
      const n = t && t.concepts ? t.concepts.filter(c => done.has(c.id)).length : 0;
      return n ? `, ${Math.round(100 * n / t.concepts.length)}% mastered` : '';
    }
    const reach = (id, next, seen = new Set()) => { for (const o of next(id)) if (!seen.has(o)){ seen.add(o); reach(o, next, seen); } return seen; };
    const into = id => nodes.filter(n => (n.to || []).includes(id)).map(n => n.id);
    const onward = id => (nodes.find(n => n.id === id).to || []).filter(o => nodes.some(n => n.id === o));

    function light(id){
      const from = id && reach(id, into), to = id && reach(id, onward);
      for (const li of rows.children){
        const k = li.dataset.id;
        li.classList.toggle('is-now', k === id);
        li.classList.toggle('is-out', !!id && k !== id && !from.has(k) && !to.has(k));
      }
      for (const p of arcs.children){
        const { a, b } = p.dataset;
        const up = id && (b === id || from.has(b)) && from.has(a), down = id && (a === id || to.has(a)) && to.has(b);
        p.setAttribute('class', !id ? '' : up ? 'is-from' : down ? 'is-to' : 'is-out');
      }
      const n = id && nodes.find(o => o.id === id);
      const count = (k, one, many) => `${k} ${k === 1 ? one : many}`;
      note.textContent = !n ? 'Choose a name to see what it came from and where it led.'
        : !from.size ? `${n === nodes[0] ? `${n.label} is where this lineage starts` : `Nobody earlier here leads to ${n.label}`}; ` +
          (to.size ? `the idea goes on to ${count(to.size, 'person', 'people')}.` : 'the line ends here.')
          : `${n.label} draws on ${count(from.size, 'person', 'people')} here, going back to ${year(Math.min(...nodes.filter(o => from.has(o.id)).map(o => o.y)))}` +
            (to.size ? `, and reaches ${to.size}.` : ', and ends the line.');
    }

    // An arc's bulge grows with the rows it spans, so long threads pass outside short ones.
    function drawArcs(){
      const box = rows.getBoundingClientRect(), W = arcs.parentElement.offsetWidth - rows.offsetWidth;
      if (!box.width) return;
      const y = new Map([...rows.children].map(li => { const r = li.querySelector('.hx-node').getBoundingClientRect(); return [li.dataset.id, r.top + r.height / 2 - box.top]; }));
      arcs.setAttribute('viewBox', `0 0 ${W} ${box.height}`); arcs.setAttribute('width', W); arcs.setAttribute('height', box.height);
      arcs.replaceChildren(...nodes.flatMap((n, i) => (n.to || []).filter(o => y.has(o)).map(o => {
        const p = document.createElementNS(NS, 'path'), span = Math.abs(nodes.findIndex(m => m.id === o) - i);
        const a = y.get(n.id), b = y.get(o), bulge = Math.min(W * 1.22, W * (0.1 + 0.155 * span));
        p.setAttribute('d', `M${W},${a} C${W - bulge},${a + (b - a) * 0.12} ${W - bulge},${b - (b - a) * 0.12} ${W},${b}`);
        p.dataset.a = n.id; p.dataset.b = o;
        p.style.setProperty('--era-color', colorOf(n));
        return p;
      })));
      light(held);
    }
    const colorOf = n => { const p = people.get(n.id); return p && eras.has(p.era) ? eras.get(p.era).color : 'var(--mute)'; };

    function show(l){
      line = l; held = null;
      nodes = l.tree.slice().sort((a, b) => a.y - b.y);
      for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.id === l.id);
      rows.replaceChildren(...nodes.map(n => {
        const li = document.createElement('li'), p = people.get(n.id), topic = (data.personTopics[n.id] || [])[0];
        li.dataset.id = n.id;
        li.style.setProperty('--era-color', colorOf(n));
        if (l.rootIds.includes(n.id)) li.classList.add('is-key');
        li.innerHTML = '<span class="hx-node" aria-hidden="true"></span><button type="button"><span class="hx-p-year"></span><span class="hx-p-name"></span></button><p></p>';
        li.querySelector('.hx-p-year').textContent = year(n.y);
        li.querySelector('.hx-p-name').textContent = n.label;
        const text = li.querySelector('p');
        text.textContent = p ? p.blurb : '';
        if (topic){
          const a = document.createElement('a');
          a.href = topic.href; a.textContent = topic.title;
          text.append(' ', a, mastered(topic.href));
        }
        window.MVHistoryTypeset(li);
        li.addEventListener('pointerenter', () => light(n.id));
        li.addEventListener('pointerleave', () => light(held));
        li.querySelector('button').addEventListener('click', () => {
          held = held === n.id ? null : n.id;
          for (const o of rows.querySelectorAll('button')) o.setAttribute('aria-pressed', held === o.parentElement.dataset.id);
          light(held);
        });
        return li;
      }));
      drawArcs();
    }

    tabs.replaceChildren(...data.lineages.map(l => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.id = l.id; b.textContent = l.title;
      b.addEventListener('click', () => show(l));
      return b;
    }));
    new ResizeObserver(drawArcs).observe(rows);
    show(data.lineages[0]);
  }

  window.MVHistoryLineage = { init };
})();
