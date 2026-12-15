// ABOUTME: The pullback widget rebuilt as a React island: edit f and g by tapping, predict |X ×_Z Y|, then reveal.
// ABOUTME: Maths is pre-typeset at build time (the `tex` prop); outcomes leave as a bubbling `mv:outcome` DOM event.
import { useRef, useState, type KeyboardEvent } from 'react';
import {
  PROMPT, explain, options, pairs, retarget, verdict,
  type Outcome, type PullbackParams,
} from './pullback';
import './pullback.css';

export interface Props {
  params: PullbackParams;
  /** TeX source → KaTeX HTML, for every string texSources(params) lists. */
  tex: Record<string, string>;
}

/**
 * The detail of the `mv:outcome` event, as the quiz and teaching runtimes publish it
 * (widgets/README.md § "Outcome events"): what the page's history recorder needs, and nothing about React.
 */
export interface OutcomeDetail {
  kind: 'prediction';
  widget: string;
  item: string;
  outcome: Outcome;
}

type SetId = 'X' | 'Y' | 'Z';

// Geometry kept identical to the legacy widget so the two compare by eye.
const GAP = 40;
const BOX_W = 96;
const SETS: Record<SetId, { x: number; y: number; anchor: 'right' | 'center' | 'left'; color: string }> = {
  X: { x: 80, y: 40, anchor: 'right', color: 'var(--blue)' },
  Z: { x: 230, y: 56, anchor: 'center', color: 'var(--mute)' },
  Y: { x: 380, y: 40, anchor: 'left', color: 'var(--blue)' },
};
const Z_COLORS = ['var(--cyan)', 'var(--orange)', 'var(--violet)', 'var(--yellow)', 'var(--pink)', 'var(--green)'];
const GRID = { x: 176, y: 214, cw: 46, ch: 36 };

function pos(set: SetId, i: number): [number, number] {
  const s = SETS[set];
  const left = s.x - BOX_W / 2;
  const x = s.anchor === 'right' ? left + BOX_W - 20 : s.anchor === 'left' ? left + 20 : s.x;
  return [x, s.y + GAP / 2 + i * GAP + (s.anchor === 'center' ? 6 : 0)];
}

/** A straight arrow from p to q, shortened so it meets the dots' edges. */
function arrowPath(p: [number, number], q: [number, number]): string {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
  const a = [p[0] + (dx / len) * 11, p[1] + (dy / len) * 11];
  const b = [q[0] - (dx / len) * 12, q[1] - (dy / len) * 12];
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
}

/** Text with `$…$` maths, the maths taken from the build-time table. */
function Rich({ text, tex }: { text: string; tex: Record<string, string> }) {
  const parts = text.split(/\$([^$]+)\$/);
  return (
    <>
      {parts.map((part, k) => {
        if (k % 2 === 0) return part;
        const html = tex[part];
        if (html === undefined) throw new Error(`PullbackPredict: no pre-rendered TeX for "${part}"`);
        return <span key={k} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </>
  );
}

export default function PullbackPredict({ params, tex }: Props) {
  const { X, Y, Z, widgetId } = params;
  const [f, setF] = useState(params.f);
  const [g, setG] = useState(params.g);
  const [held, setHeld] = useState<{ set: 'X' | 'Y'; i: number } | null>(null);
  const [committed, setCommitted] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const inPullback = pairs(f, g);
  const answer = inPullback.length;
  const offered = options(answer);
  const elems: Record<SetId, string[]> = { X, Y, Z };
  const markerId = `${widgetId}-arrowhead`;

  function report(outcome: Outcome) {
    const detail: OutcomeDetail = { kind: 'prediction', widget: widgetId, item: widgetId, outcome };
    root.current?.dispatchEvent(new CustomEvent('mv:outcome', { detail, bubbles: true }));
  }

  function reveal() {
    if (revealed) return;
    setRevealed(true);
    report(verdict(committed, answer));
  }

  function askAgain() {
    setRevealed(false);
    setCommitted(null);
  }

  function activate(set: SetId, i: number) {
    if (set === 'Z') {
      if (!held) return;
      if (held.set === 'X') setF(retarget(f, held.i, i, Z.length));
      else setG(retarget(g, held.i, i, Z.length));
      setHeld(null);
      askAgain();
      return;
    }
    setHeld(held && held.set === set && held.i === i ? null : { set, i });
  }

  function label(set: SetId, i: number): string {
    const name = elems[set][i];
    if (set === 'Z') return held ? `${name}: set ${held.set === 'X' ? 'f' : 'g'} of ${elems[held.set][held.i]} to ${name}` : name;
    if (held && held.set === set && held.i === i) return `${name} picked up; choose where it goes, or activate again to cancel`;
    const [map, values] = set === 'X' ? ['f', f] : ['g', g];
    return `${name}: ${map} sends ${name} to ${Z[values[i]]}; activate to change`;
  }

  function onKey(e: KeyboardEvent, set: SetId, i: number) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(set, i); }
    else if (e.key === 'Escape') setHeld(null);
  }

  const dotColor = (set: SetId, i: number) => (set === 'Z' ? Z_COLORS[i % Z_COLORS.length] : SETS[set].color);
  const interactive = (set: SetId) => set !== 'Z' || held !== null;
  const right = revealed && committed !== null && committed === answer;
  const wrong = revealed && committed !== null && committed !== answer;

  return (
    <div className="widget mv-pb-island" id={widgetId} ref={root} data-mv-island="pullback">
      <div className="hd">
        <div className="ttl"><Rich text={params.title} tex={tex} /></div>
        <div className="hint"><Rich text={params.hint} tex={tex} /></div>
      </div>
      <svg viewBox="0 0 460 334" width={460} height={334} role="group"
        aria-label="Sets X and Y mapping to Z by f and g, above the grid X × Y whose cells in the pullback light up after the reveal.">
        <defs>
          <marker id={markerId} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {(Object.keys(SETS) as SetId[]).map((set) => {
          const s = SETS[set];
          const live = set === 'Z' && held !== null;
          const h = elems[set].length * GAP + 14;
          return (
            <g key={set}>
              <rect x={s.x - BOX_W / 2} y={s.y - 7} width={BOX_W} height={h} rx={10} fill="var(--panel2)"
                stroke={live ? 'var(--yellow)' : s.color} strokeWidth={live ? 2 : 1} strokeDasharray={live ? undefined : '4 3'} />
              <text x={s.x} y={s.y - 15} textAnchor="middle" fontSize={15} fontWeight={600} fill={s.color}>{set}</text>
            </g>
          );
        })}
        {([['X', f], ['Y', g]] as const).map(([set, values]) =>
          values.map((z, i) => (
            <path key={`${set}${i}`} d={arrowPath(pos(set, i), pos('Z', z))} fill="none" stroke="var(--ink)"
              strokeWidth={1.8} markerEnd={`url(#${markerId})`} />
          )),
        )}
        {(Object.keys(SETS) as SetId[]).map((set) =>
          elems[set].map((name, i) => {
            const [x, y] = pos(set, i);
            const a = SETS[set].anchor;
            const isHeld = held !== null && held.set === set && held.i === i;
            const textProps = a === 'center'
              ? { x, y: y - 13, textAnchor: 'middle' as const }
              : { x: a === 'right' ? x - 14 : x + 14, y: y + 5, textAnchor: (a === 'right' ? 'end' : 'start') as 'end' | 'start' };
            const tappable = interactive(set);
            return (
              <g key={`${set}-${i}`} className={`mv-hit${isHeld ? ' is-held' : ''}`}
                {...(tappable ? {
                  role: 'button', tabIndex: 0, 'aria-label': label(set, i),
                  ...(set !== 'Z' ? { 'aria-pressed': isHeld } : {}),
                  onClick: () => activate(set, i), onKeyDown: (e: KeyboardEvent) => onKey(e, set, i),
                } : {})}>
                {tappable && <circle cx={x} cy={y} r={20} fill="transparent" />}
                <circle cx={x} cy={y} r={7} fill={isHeld ? 'var(--yellow)' : dotColor(set, i)} stroke="var(--panel)" strokeWidth={1.5} />
                <text fontSize={15} {...textProps}>{name}</text>
                {tappable && <circle className="mv-ring" cx={x} cy={y} r={12} />}
              </g>
            );
          }),
        )}
        <g>
          <text x={GRID.x - 52} y={GRID.y - 14} fontSize={14} fill="var(--mute)" textAnchor="middle">X × Y</text>
          {Y.map((name, j) => {
            const x = GRID.x + j * GRID.cw + GRID.cw / 2;
            return (
              <g key={`col${j}`}>
                <circle cx={x - 13} cy={GRID.y - 19} r={5} fill={dotColor('Z', g[j])} />
                <text x={x + 4} y={GRID.y - 14} fontSize={15} textAnchor="middle">{name}</text>
              </g>
            );
          })}
          {X.map((name, i) => {
            const y = GRID.y + i * GRID.ch + GRID.ch / 2;
            return (
              <g key={`row${i}`}>
                <circle cx={GRID.x - 40} cy={y} r={5} fill={dotColor('Z', f[i])} />
                <text x={GRID.x - 10} y={y + 5} fontSize={15} textAnchor="end">{name}</text>
                {Y.map((_, j) => {
                  const lit = revealed && inPullback.some(([a, b]) => a === i && b === j);
                  const cx = GRID.x + j * GRID.cw, cy = GRID.y + i * GRID.ch;
                  return (
                    <g key={j} data-in-pullback={lit ? 'true' : undefined}>
                      <rect x={cx + 2} y={cy + 2} width={GRID.cw - 4} height={GRID.ch - 4} rx={5}
                        fill={lit ? 'var(--ok-bg)' : 'var(--panel2)'} stroke={lit ? 'var(--green)' : 'var(--line)'} strokeWidth={lit ? 2 : 1} />
                      {lit && <text x={cx + GRID.cw / 2} y={cy + GRID.ch / 2 + 5} textAnchor="middle" fontSize={15} fill="var(--green-soft)">✓</text>}
                    </g>
                  );
                })}
              </g>
            );
          })}
          <text x={GRID.x + 3 * GRID.cw + 14} y={GRID.y + 1.5 * GRID.ch + 5} fontSize={14} fill="var(--mute)">
            {revealed ? `${answer} ${answer === 1 ? 'pair' : 'pairs'}` : 'hidden until you check'}
          </text>
        </g>
      </svg>
      <div className={`mv-commit${right ? ' is-right' : ''}${wrong ? ' is-wrong' : ''}`}
        data-state={revealed ? 'revealed' : committed !== null ? 'committed' : 'asking'}>
        <div className="mv-commit-q"><Rich text={PROMPT} tex={tex} /></div>
        <div className={`mv-choices${revealed ? ' is-marked' : ''}`} role="radiogroup" aria-label="your prediction">
          {offered.map((v) => {
            const isPick = committed === v, isAnswer = revealed && v === answer;
            const tag = !revealed ? '' : isAnswer ? (isPick ? '✓ your pick' : '✓ answer') : isPick ? '✗ your pick' : '';
            const cls = ['mv-choice', !revealed && isPick && 'is-picked', isAnswer && 'is-answer', revealed && isPick && !isAnswer && 'is-wrong']
              .filter(Boolean).join(' ');
            return (
              <button key={v} type="button" role="radio" aria-checked={isPick} className={cls}
                disabled={revealed && !isPick && !isAnswer} onClick={() => { if (!revealed) setCommitted(v); }}>
                <span className="mv-choice-body">{v}</span>
                <span className="mv-choice-tag">{tag}</span>
              </button>
            );
          })}
        </div>
        <div className="mv-commit-acts">
          {!revealed && (
            <button type="button" className="mv-commit-reveal" disabled={committed === null} onClick={reveal}>check my prediction</button>
          )}
          {!revealed && committed === null && <button type="button" className="mv-linkbtn" onClick={reveal}>just show me</button>}
          {revealed && <button type="button" className="mv-linkbtn mv-commit-again" onClick={askAgain}>ask again</button>}
        </div>
        <div className="mv-commit-out" aria-live="polite">
          {revealed && (
            <>
              {right && <><strong>Your prediction holds.</strong>{' '}</>}
              {wrong && <><strong>Not what you predicted.</strong>{' '}</>}
              <Rich text={explain(f, g, Z.length)} tex={tex} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
