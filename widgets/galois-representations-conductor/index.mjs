// galois-representations-conductor widget — bespoke semantic registry entry.
//
//   renderMarkup(params)  -> <div class="widget" id="..."> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// Pure functions of params. The Artin conductor N = prod p^{f_p} of the l-adic
// representation rho_{E,l} of an elliptic curve, read off the reduction type at
// each bad prime: f_p = dim V - dim V^{I_p} + (Swan/wild term).
//
// The table is HTML, not SVG, so its headers and entries are typeset by KaTeX
// (through the page-global setMathHTML) and it reflows on a narrow screen.
// The explanation lives in the section prose; the readout only says what the
// chosen curve's bad primes contribute.

import { escapeHtml } from '../_shared/escape.mjs';

export function renderMarkup(params) {
  const { widgetId, title, hint } = params;
  const hintHtml = hint ? `<div class="hint">${escapeHtml(hint)}</div>` : '';
  const btn = (c, on) =>
    `<button type="button" data-c="${c}" class="${on ? 'active' : ''}" aria-pressed="${on ? 'true' : 'false'}">${c}</button>`;
  return (
    `<div class="widget" id="${widgetId}">\n` +
    `  <div class="hd"><div class="ttl">${escapeHtml(title)}</div>${hintHtml}</div>\n` +
    `  <div class="row" id="${widgetId}-btns">\n` +
    `    <label>curve:</label>\n` +
    `    ${btn('11a', true)}\n    ${btn('14a', false)}\n    ${btn('20a', false)}\n    ${btn('27a', false)}\n    ${btn('32a', false)}\n` +
    `  </div>\n` +
    `  <div class="gc-wrap">\n` +
    `    <table class="gc-table" id="${widgetId}-table">\n` +
    `      <caption>Bad primes of $E$, for $V = V_\\ell E$ ($\\dim V = 2$, $\\ell \\neq p$): tame part $\\varepsilon_p = 2 - \\dim V^{I_p}$, wild part $\\delta_p$, exponent $f_p = \\varepsilon_p + \\delta_p$</caption>\n` +
    `      <thead><tr><th>$p$</th><th>reduction</th><th>$\\dim V^{I_p}$</th><th>$\\varepsilon_p$</th><th>$\\delta_p$</th><th>$f_p$</th></tr></thead>\n` +
    `      <tbody id="${widgetId}-rows"></tbody>\n` +
    `    </table>\n` +
    `  </div>\n` +
    `  <div class="gc-total" id="${widgetId}-total"></div>\n` +
    `  <div class="readout" id="${widgetId}-out"></div>\n` +
    `</div>`
  );
}

// The client script is written as a raw template so it reads as the JS the
// browser runs: a TeX backslash is doubled once, for the client's own string
// literals, and nothing else is escaped.
export function renderScript(params) {
  const { widgetId } = params;
  return String.raw`<script>
/* galois-representations-conductor widget: ${widgetId} */
(function(){
  var rows=document.getElementById('${widgetId}-rows'), total=document.getElementById('${widgetId}-total');
  var out=document.getElementById('${widgetId}-out'), btns=document.getElementById('${widgetId}-btns');
  if(!rows||!total||!out||!btns) return;
  // t: reduction type; dv: dim V^{I_p}; w: Swan (wild) term
  var CURVES={
    '11a':{N:11, bad:[{p:11,t:'split multiplicative',dv:1,w:0}]},
    '14a':{N:14, bad:[{p:2,t:'multiplicative',dv:1,w:0},{p:7,t:'multiplicative',dv:1,w:0}]},
    '20a':{N:20, bad:[{p:2,t:'additive',dv:0,w:0},{p:5,t:'multiplicative',dv:1,w:0}]},
    '27a':{N:27, bad:[{p:3,t:'additive, wild',dv:0,w:1}]},
    '32a':{N:32, bad:[{p:2,t:'additive, wild',dv:0,w:3}]}
  };
  var cur='11a';
  function why(b){
    if(b.dv===1) return 'multiplicative reduction at $'+b.p+'$, where inertia fixes a line, so $f_{'+b.p+'} = 1$';
    if(b.w===0) return 'additive reduction at $'+b.p+'$, where inertia fixes no vector, so $f_{'+b.p+'} = 2$';
    return 'additive, wild reduction at $'+b.p+'$: no inertia invariants plus a Swan term $\\delta_{'+b.p+'} = '+b.w+'$, so $f_{'+b.p+'} = '+(2+b.w)+'$';
  }
  function draw(){
    var C=CURVES[cur], prod=1, parts=[], html='';
    C.bad.forEach(function(b){
      var eps=2-b.dv, f=eps+b.w; prod*=Math.pow(b.p,f); parts.push(b.p+'^{'+f+'}');
      var cls = b.w>0 ? 'gc-wild' : (b.dv===1 ? 'gc-mult' : 'gc-add');
      html+='<tr class="'+cls+'"><td>$'+b.p+'$</td><td>'+b.t+'</td><td>$'+b.dv+'$</td><td>$'+eps+'$</td><td>$'+b.w+'$</td><td><strong>$'+f+'$</strong></td></tr>';
    });
    setMathHTML(rows, html);
    // write p^1 as p, and skip the factored form when it is just the number
    var factored=parts.join(' \\cdot ').replace(/\^\{1\}/g,'');
    var ok = prod===C.N;
    setMathHTML(total, '$N = \\prod_p p^{f_p} = '+(factored===String(prod) ? '' : factored+' = ')+prod+'$'
      + (ok ? ' <span class="gc-ok">= the conductor of '+cur+' ✓</span>' : ' <span class="gc-bad">≠ the conductor '+C.N+'</span>'));
    var whys=C.bad.map(why);
    setMathHTML(out, cur+' has '+whys.join('; and ')+'. Every other prime is good, with $f_p = 0$.');
  }
  btns.addEventListener('click', function(e){ var b=e.target.closest('button'); if(!b) return; cur=b.getAttribute('data-c');
    Array.prototype.forEach.call(btns.querySelectorAll('button'), function(x){ var on=x===b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on?'true':'false'); });
    draw(); });
  draw();
})();
</script>`;
}
