#!/usr/bin/env node
// ABOUTME: Local preview command for a chapter or story at three widths (375 / 768 / 1280 px) with synchronized
// ABOUTME: theme switching (dark / light / contrast), anchor jump, grayscale toggle, and reproducible starting state (#637).
//
// Usage:
//   node scripts/preview-chapter.mjs <topic-or-story> [options]
//
// Examples:
//   node scripts/preview-chapter.mjs category-theory
//   node scripts/preview-chapter.mjs category-theory#c-functor --theme light --port 4173
//   node scripts/preview-chapter.mjs stories/waves --widths 375,768,1280 --theme contrast
//   node scripts/preview-chapter.mjs galois --mastered groups-basics,field-extensions --state fresh
//   node scripts/preview-chapter.mjs category-theory --root /tmp/mv-site

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_WIDTHS,
  STATES,
  THEMES,
  parseMasteredIds,
  parseStateMode,
  parseTheme,
  parseWidths,
  resolvePreviewTarget,
  sanitizeAnchor,
  startChapterPreviewServer,
} from './lib/chapter-preview.mjs';
import { renderDoc } from './lib/render-doc.mjs';
import { storiesDir, storyPagePath, storyPagesDir, topicPagePath, topicPagesDir } from './lib/site-files.mjs';
import { storyIndex, storyNeighbours } from './lib/story-index.mjs';
import { renderStory } from './lib/story-shell.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const HELP = `Usage: node scripts/preview-chapter.mjs <target> [options]

Starts a local HTTP workbench previewing a chapter, story, or page side by side
at multiple widths (default: ${DEFAULT_WIDTHS.join(', ')} px) with synchronized
theme switching (${THEMES.join(' / ')}) and a reproducible starting state.

Arguments:
  <target>                 Topic slug (category-theory), topic#anchor, story
                           (stories/waves), or served HTML path (index.html)

Options:
  --root <dir>             Serve a built site or alternate checkout (default: repo root)
  --port <n>               Bind a specific 127.0.0.1 port (default: ephemeral)
  --widths <w1,w2,...>     Comma-separated CSS pixel widths (default: ${DEFAULT_WIDTHS.join(',')})
  --theme <mode>           Starting theme: ${THEMES.join(' | ')} (default: dark)
  --anchor <id>            Jump all viewports to #<id> on load
  --state <mode>           Starting browser storage: ${STATES.join(' | ')} (default: fresh)
  --mastered <id1,id2>     Seed mvnb.progress.v1 with v1 mastery for these concept IDs
  --grayscale              Start with grayscale filter enabled (color-independence check)
  --rebuild                Re-render the target topic/story HTML from JSON before serving
  --no-build               Never render missing HTML automatically; fail if unbuilt
  -h, --help               Show this help text
`;

export function parseCliArgs(argv) {
  const opts = {
    target: null,
    rootDir: repoRoot,
    port: 0,
    widths: [...DEFAULT_WIDTHS],
    theme: 'dark',
    anchor: '',
    state: 'fresh',
    mastered: [],
    grayscale: false,
    rebuild: false,
    noBuild: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      opts.help = true;
      continue;
    }
    if (a === '--grayscale') {
      opts.grayscale = true;
      continue;
    }
    if (a === '--rebuild') {
      opts.rebuild = true;
      continue;
    }
    if (a === '--no-build') {
      opts.noBuild = true;
      continue;
    }
    const nextValue = (flag) => {
      if (i + 1 >= argv.length) throw new Error(`${flag} requires a value`);
      return argv[++i];
    };
    if (a === '--root') {
      opts.rootDir = resolve(nextValue(a));
    } else if (a === '--port') {
      const raw = nextValue(a);
      if (!/^\d+$/.test(raw) || Number(raw) > 65535) throw new Error(`Invalid port "${raw}"`);
      opts.port = Number(raw);
    } else if (a === '--widths') {
      opts.widths = parseWidths(nextValue(a));
    } else if (a === '--theme') {
      opts.theme = parseTheme(nextValue(a));
    } else if (a === '--anchor') {
      opts.anchor = sanitizeAnchor(nextValue(a));
    } else if (a === '--state') {
      opts.state = parseStateMode(nextValue(a));
    } else if (a === '--mastered') {
      opts.mastered = parseMasteredIds(nextValue(a));
    } else if (a.startsWith('-')) {
      throw new Error(`Unknown option: ${a}`);
    } else if (!opts.target) {
      opts.target = a;
    } else {
      throw new Error(`Unexpected extra argument: ${a}`);
    }
  }
  return opts;
}

/** Render a single topic or story into build/ when serving a checkout and HTML is missing or --rebuild was requested. */
export async function ensureTargetRendered(rootDir, target, { rebuild = false, noBuild = false } = {}) {
  const root = resolve(rootDir);
  if (!target.needsRender && !rebuild) return false;
  if (noBuild) {
    if (target.needsRender) {
      throw new Error(`Rendered HTML for "${target.pagePath}" is missing and --no-build was set. Run node scripts/build-pages.mjs first.`);
    }
    return false;
  }

  if (target.kind === 'topic') {
    const src = join(root, 'content', `${target.slug}.json`);
    if (!existsSync(src)) {
      if (target.needsRender) throw new Error(`Cannot render "${target.pagePath}": ${src} not found`);
      return false;
    }
    const html = await renderDoc(JSON.parse(readFileSync(src, 'utf8')));
    mkdirSync(topicPagesDir(root), { recursive: true });
    writeFileSync(topicPagePath(root, target.slug), html, 'utf8');
    return true;
  }

  if (target.kind === 'story') {
    const src = join(storiesDir(root), `${target.slug}.json`);
    if (!existsSync(src)) {
      if (target.needsRender) throw new Error(`Cannot render "${target.pagePath}": ${src} not found`);
      return false;
    }
    const doc = JSON.parse(readFileSync(src, 'utf8'));
    const index = storyIndex(root);
    const html = renderStory(doc, { neighbours: storyNeighbours(index, target.slug) });
    mkdirSync(storyPagesDir(root), { recursive: true });
    writeFileSync(storyPagePath(root, target.slug), html, 'utf8');
    return true;
  }

  return false;
}

async function main() {
  let opts;
  try {
    opts = parseCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`preview-chapter: ${err.message}`);
    console.error('Run with --help for usage.');
    process.exit(2);
  }
  if (opts.help) {
    process.stdout.write(HELP);
    return;
  }
  if (!opts.target) {
    console.error('preview-chapter: missing <target> (for example: category-theory or stories/waves)');
    console.error('Run with --help for usage.');
    process.exit(2);
  }

  let target;
  try {
    target = resolvePreviewTarget(opts.rootDir, opts.target);
    const rendered = await ensureTargetRendered(opts.rootDir, target, {
      rebuild: opts.rebuild,
      noBuild: opts.noBuild,
    });
    if (rendered) {
      target = resolvePreviewTarget(opts.rootDir, opts.target);
      console.log(`Rendered ${target.pagePath}`);
    }
  } catch (err) {
    console.error(`preview-chapter: ${err.message}`);
    process.exit(1);
  }

  const server = await startChapterPreviewServer({
    rootDir: opts.rootDir,
    target,
    widths: opts.widths,
    theme: opts.theme,
    state: opts.state,
    anchor: opts.anchor || target.anchorFromTarget,
    mastered: opts.mastered,
    grayscale: opts.grayscale,
    port: opts.port,
  });

  console.log(`Chapter preview ready (${target.pagePath})`);
  console.log(`  Workbench: ${server.previewUrl}`);
  console.log(`  Direct:    ${server.directUrl}`);
  console.log(`  Widths:    ${opts.widths.join('px, ')}px`);
  console.log(`  Theme:     ${opts.theme} | State: ${opts.state}${opts.mastered.length ? ` | Mastered: ${opts.mastered.join(', ')}` : ''}${opts.grayscale ? ' | Grayscale' : ''}`);
  console.log('Press Ctrl+C to stop.');

  const shutdown = async () => {
    await server.close();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
