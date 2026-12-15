// ABOUTME: Component test for the pullback island, run in jsdom with no browser: predict wrong, ask again,
// ABOUTME: edit a map by tapping, predict right; checks the verdicts, the lit grid and the outcome events.
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import katex from 'katex';
import { afterEach, describe, expect, it } from 'vitest';
import PullbackPredict from '../../src/islands/pullback/PullbackPredict';
import { texSources, type PullbackParams } from '../../src/islands/pullback/pullback';

const params: PullbackParams = {
  widgetId: 'w-pb-island',
  title: 'Pullback in $\\mathsf{Set}$: predict its size',
  hint: 'tap an element of $X$ or $Y$, then an element of $Z$',
  X: ['x₁', 'x₂', 'x₃'],
  Y: ['y₁', 'y₂', 'y₃'],
  Z: ['z₁', 'z₂'],
  f: [0, 0, 1],
  g: [0, 1, 1],
};

const tex = Object.fromEntries(texSources(params).map((s) => [s, katex.renderToString(s, { throwOnError: true })]));

function setup() {
  const outcomes: Array<{ kind: string; widget: string; item: string; outcome: string }> = [];
  const user = userEvent.setup();
  const view = render(<PullbackPredict params={params} tex={tex} />);
  view.container.addEventListener('mv:outcome', (e) => outcomes.push((e as CustomEvent).detail));
  return { user, outcomes, view };
}

const choice = (n: number) => screen.getByRole('radio', { name: new RegExp(`^${n}\\b`) });
const litCells = (c: HTMLElement) => c.querySelectorAll('[data-in-pullback="true"]').length;

afterEach(cleanup);

describe('PullbackPredict', () => {
  it('renders the title as typeset maths and keeps the grid dark before a prediction', () => {
    const { view } = setup();
    expect(view.container.querySelector('.ttl .katex')).not.toBeNull();
    expect((screen.getByRole('button', { name: 'check my prediction' }) as HTMLButtonElement).disabled).toBe(true);
    expect(litCells(view.container)).toBe(0);
    expect(screen.getByText('hidden until you check')).toBeTruthy();
  });

  it('a wrong prediction is marked wrong, lights the grid and reports a wrong outcome', async () => {
    const { user, outcomes, view } = setup();
    await user.click(choice(3));
    await user.click(screen.getByRole('button', { name: 'check my prediction' }));
    expect(screen.getByText('Not what you predicted.')).toBeTruthy();
    expect(within(choice(3)).getByText('✗ your pick')).toBeTruthy();
    expect(within(choice(4)).getByText('✓ answer')).toBeTruthy();
    expect(litCells(view.container)).toBe(4);
    expect(screen.getByText('4 pairs')).toBeTruthy();
    expect(outcomes).toEqual([{ kind: 'prediction', widget: 'w-pb-island', item: 'w-pb-island', outcome: 'wrong' }]);
  });

  it('after editing f by tapping, a right prediction holds and reports a correct outcome', async () => {
    const { user, outcomes, view } = setup();
    // x₃ ↦ z₁ makes f constant at z₁: the pullback is X × g⁻¹(z₁), 3 × 1 = 3.
    await user.click(screen.getByRole('button', { name: /^x₃/ }));
    await user.click(screen.getByRole('button', { name: /^z₁/ }));
    expect(screen.getByRole('button', { name: /^x₃.*z₁/ })).toBeTruthy();
    await user.click(choice(3));
    await user.click(screen.getByRole('button', { name: 'check my prediction' }));
    expect(screen.getByText('Your prediction holds.')).toBeTruthy();
    expect(litCells(view.container)).toBe(3);
    expect(outcomes).toEqual([{ kind: 'prediction', widget: 'w-pb-island', item: 'w-pb-island', outcome: 'correct' }]);
  });

  it('ask again hides the grid and clears the pick; just show me reveals without a commitment', async () => {
    const { user, outcomes, view } = setup();
    await user.click(choice(4));
    await user.click(screen.getByRole('button', { name: 'check my prediction' }));
    await user.click(screen.getByRole('button', { name: 'ask again' }));
    expect(litCells(view.container)).toBe(0);
    expect(choice(4).getAttribute('aria-checked')).toBe('false');
    await user.click(screen.getByRole('button', { name: 'just show me' }));
    expect(litCells(view.container)).toBe(4);
    expect(outcomes.map((o) => o.outcome)).toEqual(['correct', 'shown']);
  });

  it('editing a map after the reveal asks again', async () => {
    const { user, view } = setup();
    await user.click(screen.getByRole('button', { name: 'just show me' }));
    await user.click(screen.getByRole('button', { name: /^y₁/ }));
    await user.click(screen.getByRole('button', { name: /^z₂/ }));
    expect(litCells(view.container)).toBe(0);
    expect((screen.getByRole('button', { name: 'check my prediction' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
