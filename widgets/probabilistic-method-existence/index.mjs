// ABOUTME: Renderer for the tournament-paths figure module: the widget chrome, its static form (one tournament with a
// ABOUTME: Hamilton path marked) and the controls and chart the module brings to life.
//
// No script: the template loads js/figures/tournament-paths.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { figureWidget } from '../_shared/static-figure.mjs';
import { N_MAX, N_MIN, START, meanCount, tournamentSvg } from '../../js/figures/tournament-paths-scene.mjs';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'tournament-paths',
    title: params.title,
    hint: params.hint,
    boardClass: 'mv-charted',
    board: `<div id="${id}-graph">${tournamentSvg(START, id)}</div><div id="${id}-chart" class="mv-chart mv-live-only"></div>`,
    controls: `<label for="${id}-n">vertices $n=$ <output id="${id}-nval">${START.n}</output></label><input type="range" id="${id}-n" min="${N_MIN}" max="${N_MAX}" step="1" value="${START.n}">`
      + `<button type="button" id="${id}-one">draw one</button><button type="button" id="${id}-many">draw 200</button><button type="button" id="${id}-best">show the best so far</button>`,
    readout: `This tournament has $X = ${START.count}$. The mean over all tournaments on $${START.n}$ vertices is $n!/2^{n-1} = ${meanCount(START.n)}$.`,
  });
}

export function renderScript() {
  return '';
}
