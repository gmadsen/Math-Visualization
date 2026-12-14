// ABOUTME: The mathematics and wording of the pullback widget, free of any UI framework: pairs of X ×_Z Y,
// ABOUTME: the offered options, the verdict, editing a map, the explanation, and the TeX it can ever display.

/** The widget's parameters. Validated at build time by params.ts; this is the type the island sees. */
export interface PullbackParams {
  widgetId: string;
  /** Header strings; may contain `$…$` maths. */
  title: string;
  hint: string;
  X: string[];
  Y: string[];
  Z: string[];
  /** f: X → Z and g: Y → Z, as the index in Z of each element's image. */
  f: number[];
  g: number[];
}

export type Pair = [number, number];
export type Outcome = 'correct' | 'wrong' | 'shown';

/** X ×_Z Y = {(x, y) : f(x) = g(y)}, as index pairs in row-major order. */
export function pairs(f: readonly number[], g: readonly number[]): Pair[] {
  const out: Pair[] = [];
  f.forEach((zx, i) => g.forEach((zy, j) => { if (zx === zy) out.push([i, j]); }));
  return out;
}

/** For each z: [|f⁻¹(z)|, |g⁻¹(z)|]. */
export function fibres(f: readonly number[], g: readonly number[], nZ: number): Array<[number, number]> {
  return Array.from({ length: nZ }, (_, z) => [f.filter((v) => v === z).length, g.filter((v) => v === z).length]);
}

/** Up to four distinct non-negative sizes around the answer, ascending; the answer is always one. */
export function options(answer: number): number[] {
  const c = [answer, answer + 1, Math.max(0, answer - 1), answer + 2, Math.max(0, answer - 2)];
  return [...new Set(c)].slice(0, 4).sort((p, q) => p - q);
}

export function verdict(committed: number | null, answer: number): Outcome {
  if (committed === null) return 'shown';
  return committed === answer ? 'correct' : 'wrong';
}

/** A copy of the map with element i sent to z, for a codomain of nZ elements. */
export function retarget(map: readonly number[], i: number, z: number, nZ: number): number[] {
  if (!Number.isInteger(z) || z < 0 || z >= nZ) throw new RangeError(`target ${z} is outside Z`);
  return map.map((v, k) => (k === i ? z : v));
}

export const PROMPT = 'With $f$ and $g$ as drawn, how many elements does $X\\times_Z Y$ have?';

/** One sentence, the same as the legacy widget's: the size, built fibre by fibre. */
export function explain(f: readonly number[], g: readonly number[], nZ: number): string {
  const a = pairs(f, g).length;
  const parts = fibres(f, g, nZ).map(([nx, ny], z) => `over $z_${z + 1}$, $${nx}\\times ${ny}$`);
  return `${parts.join(' and ')} pairs, so $|X\\times_Z Y|=${a}$: a pullback in $\\mathsf{Set}$ is a fibre-by-fibre product.`;
}

/** The `$…$` bodies in a string, in order. */
export function mathIn(s: string): string[] {
  return [...s.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
}

/**
 * Every TeX string the island can display, so the page can typeset them at
 * build time and the island ships no KaTeX. Explanations depend on the maps,
 * so this enumerates every fibre size and every pullback size that can occur.
 */
export function texSources(p: PullbackParams): string[] {
  const out = new Set<string>([...mathIn(p.title), ...mathIn(p.hint), ...mathIn(PROMPT), '\\mathsf{Set}']);
  p.Z.forEach((_, z) => out.add(`z_${z + 1}`));
  for (let nx = 0; nx <= p.X.length; nx++) for (let ny = 0; ny <= p.Y.length; ny++) out.add(`${nx}\\times ${ny}`);
  for (let a = 0; a <= p.X.length * p.Y.length; a++) out.add(`|X\\times_Z Y|=${a}`);
  return [...out];
}
