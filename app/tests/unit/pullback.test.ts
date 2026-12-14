// ABOUTME: Unit tests for the pullback island's logic: the pullback's pairs, the offered options, the verdict,
// ABOUTME: editing a map, the explanation, and the list of TeX the island needs pre-rendered at build time.
import { describe, expect, it } from 'vitest';
import {
  explain, fibres, mathIn, options, pairs, retarget, texSources, verdict,
  type PullbackParams,
} from '../../src/islands/pullback/pullback';
import { parsePullbackParams } from '../../src/islands/pullback/params';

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

describe('pairs', () => {
  it('is every (x, y) with f(x) = g(y)', () => {
    expect(pairs(params.f, params.g)).toEqual([[0, 0], [1, 0], [2, 1], [2, 2]]);
  });
  it('is empty when the images are disjoint', () => {
    expect(pairs([0, 0], [1, 1, 1])).toEqual([]);
  });
});

describe('fibres', () => {
  it('counts the preimage of each z under f and under g', () => {
    expect(fibres(params.f, params.g, 2)).toEqual([[2, 1], [1, 2]]);
  });
});

describe('options', () => {
  it('offers the first four distinct of a, a+1, a-1, a+2, a-2 (as the legacy widget does), ascending', () => {
    expect(options(4)).toEqual([3, 4, 5, 6]);
  });
  it('never offers a negative size', () => {
    expect(options(0)).toEqual([0, 1, 2]);
    expect(options(1)).toEqual([0, 1, 2, 3]);
  });
});

describe('verdict', () => {
  it('is correct, wrong, or shown when the reader did not commit', () => {
    expect(verdict(4, 4)).toBe('correct');
    expect(verdict(3, 4)).toBe('wrong');
    expect(verdict(null, 4)).toBe('shown');
  });
});

describe('retarget', () => {
  it('sends one element to a new place without touching the original', () => {
    const f = [0, 0, 1];
    expect(retarget(f, 1, 1, 2)).toEqual([0, 1, 1]);
    expect(f).toEqual([0, 0, 1]);
  });
  it('rejects a target outside Z', () => {
    expect(() => retarget([0], 0, 2, 2)).toThrow(RangeError);
  });
});

describe('explain', () => {
  it('builds the size fibre by fibre', () => {
    expect(explain(params.f, params.g, params.Z.length)).toBe(
      'over $z_1$, $2\\times 1$ and over $z_2$, $1\\times 2$ pairs, so $|X\\times_Z Y|=4$: '
      + 'a pullback in $\\mathsf{Set}$ is a fibre-by-fibre product.',
    );
  });
});

describe('texSources', () => {
  it('covers the maths of every explanation any edit can produce', () => {
    const needed = new Set(texSources(params));
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) {
      for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) for (let h = 0; h < 2; h++) {
        for (const m of mathIn(explain([a, b, c], [d, e, h], 2))) expect(needed).toContain(m);
      }
    }
    for (const m of mathIn(params.title)) expect(needed).toContain(m);
  });
});

describe('parsePullbackParams', () => {
  it('accepts well-formed data', () => {
    expect(parsePullbackParams(params)).toEqual(params);
  });
  it('rejects a map whose length differs from its domain', () => {
    expect(() => parsePullbackParams({ ...params, f: [0, 1] })).toThrow(/f/);
  });
  it('rejects a map value outside Z', () => {
    expect(() => parsePullbackParams({ ...params, g: [0, 1, 2] })).toThrow(/g/);
  });
});
