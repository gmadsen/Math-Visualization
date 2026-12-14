// ABOUTME: The de Moivre–Laplace widget's clock, shared by its rebuilds: a Play/Pause button and a scrub slider
// ABOUTME: for n (the original's animated-svg-2d controls), calling draw(n) on every change.
window.dmlControls = function (draw) {
  const play = document.getElementById('dml-play'), scrub = document.getElementById('dml-n');
  let timer = null;
  function set(n) { scrub.value = n; draw(n); }
  function stop() { clearInterval(timer); timer = null; play.textContent = '▶ Play'; play.setAttribute('aria-pressed', 'false'); }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (+scrub.value >= DML.N_MAX) set(DML.N_MIN);
    play.textContent = '❚❚ Pause'; play.setAttribute('aria-pressed', 'true');
    // The original runs 38 steps in 6 s.
    timer = setInterval(() => { const n = +scrub.value + 1; if (n > DML.N_MAX) stop(); else set(n); }, 160);
  });
  scrub.addEventListener('input', () => { stop(); draw(+scrub.value); });
  return { set, get: () => +scrub.value };
};
