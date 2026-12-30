// ec-disc widget — "Discriminant watch" on the elliptic-curves topic.
//
//   renderMarkup(params)  -> <div class="widget"> ... </div>
//   renderScript(params)  -> <script> ... </script>
//
// Migrated from a verbatim (opaque bodyMarkup/bodyScript) slug to a semantic
// renderer: the slider ranges/defaults (params.a, params.b), header title/hint,
// and DOM id prefix are now inspectable params. The discriminant of
// y^2 = x^3 + a x + b is Delta = -16(4a^3 + 27 b^2); the readout classifies the
// real locus. Output is visually identical to the pre-migration widget.

import { escapeHtml } from '../_shared/escape.mjs';

export function renderMarkup(params) {
  const { widgetId, title, hint, idPrefix, a, b } = params;
  return (
    `<div class="widget" id="${widgetId}">\n` +
    `<div class="hd"><span class="ttl">${escapeHtml(title)}</span><span class="hint">${escapeHtml(hint)}</span></div>\n` +
    `<div class="row">\n` +
    `  <label>$a$ <input type="range" id="${idPrefix}-a" min="${a.min}" max="${a.max}" step="${a.step}" value="${a.value}"></label>\n` +
    `  <span id="${idPrefix}-aval" class="small">${a.value}</span>\n` +
    `</div>\n` +
    `<div class="row">\n` +
    `  <label>$b$ <input type="range" id="${idPrefix}-b" min="${b.min}" max="${b.max}" step="${b.step}" value="${b.value}"></label>\n` +
    `  <span id="${idPrefix}-bval" class="small">${b.value}</span>\n` +
    `</div>\n` +
    `<div id="${idPrefix}-out" class="readout"></div>\n` +
    `</div>`
  );
}

export function renderScript(params) {
  const { idPrefix } = params;
  return (
    `<script>\n` +
    `(function(){\n` +
    `  const A = document.getElementById('${idPrefix}-a');\n` +
    `  const B = document.getElementById('${idPrefix}-b');\n` +
    `  const Av = document.getElementById('${idPrefix}-aval');\n` +
    `  const Bv = document.getElementById('${idPrefix}-bval');\n` +
    `  const out = document.getElementById('${idPrefix}-out');\n` +
    `  function upd(){\n` +
    `    const a = +A.value, b = +B.value;\n` +
    `    Av.textContent = a.toFixed(2);\n` +
    `    Bv.textContent = b.toFixed(2);\n` +
    `    const d = -16*(4*a*a*a + 27*b*b);\n` +
    `    let msg = '$\\\\Delta = -16(4a^3 + 27b^2) = ' + (Math.abs(d) < 1e-9 ? '0' : d.toFixed(2)) + '$\\n';\n` +
    `    // On the slider grid a non-zero discriminant is at least 0.008 in size, so 1e-9 only absorbs rounding.\n` +
    `    if(Math.abs(d) < 1e-9){\n` +
    `      const r = a === 0 ? 0 : -3*b/(2*a);   // double root of x^3 + ax + b\n` +
    `      msg += 'Singular: ' + (r === 0 ? 'a cusp at $(0, 0)$.' : (r > 0 ? 'a node at' : 'a node whose real picture is an isolated point, at') + ' $(' + (+r.toFixed(3)) + ', 0)$.');\n` +
    `    } else if(d > 0) msg += 'Smooth, and the real points form two components: an oval and an unbounded arm.';\n` +
    `    else msg += 'Smooth, and the real points form one unbounded component.';\n` +
    `    setMathHTML(out, msg);\n` +
    `  }\n` +
    `  A.addEventListener('input', upd);\n` +
    `  B.addEventListener('input', upd);\n` +
    `  upd();\n` +
    `})();\n` +
    `</script>`
  );
}
