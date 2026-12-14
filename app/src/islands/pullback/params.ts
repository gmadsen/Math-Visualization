// ABOUTME: Build-time validation of the pullback island's parameters (zod), checked against PullbackParams.
// ABOUTME: Imported by the page and tests only, so zod never reaches the browser.
import { z } from 'astro/zod';
import type { PullbackParams } from './pullback';

const elems = z.array(z.string().min(1)).min(1).max(6);

export const pullbackParamsSchema = z
  .object({
    widgetId: z.string().regex(/^[A-Za-z][\w-]*$/),
    title: z.string().min(1),
    hint: z.string(),
    X: elems,
    Y: elems,
    Z: elems,
    f: z.array(z.number().int().nonnegative()),
    g: z.array(z.number().int().nonnegative()),
  })
  .strict()
  .superRefine((p, ctx) => {
    for (const [name, dom] of [['f', p.X], ['g', p.Y]] as const) {
      const map = p[name];
      if (map.length !== dom.length) {
        ctx.addIssue({ code: 'custom', path: [name], message: `${name} has ${map.length} values for ${dom.length} elements` });
      }
      if (map.some((v) => v >= p.Z.length)) {
        ctx.addIssue({ code: 'custom', path: [name], message: `${name} sends an element outside Z` });
      }
    }
  });

// If the schema and the island's interface drift apart, this line stops compiling.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _schemaMatchesInterface: Same<z.infer<typeof pullbackParamsSchema>, PullbackParams> = true;
void _schemaMatchesInterface;

export function parsePullbackParams(data: unknown): PullbackParams {
  const r = pullbackParamsSchema.safeParse(data);
  if (!r.success) {
    throw new Error(`pullback params: ${r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  }
  return r.data;
}
