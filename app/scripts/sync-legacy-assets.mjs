// ABOUTME: Copies what the legacy page runtime needs into public/ before a build: the repo's css/, js/ and fonts/ as they
// ABOUTME: are, the concept graph and each topic's part of it, quiz banks, changelogs and JSXGraph (existing build outputs), and KaTeX from node_modules.
//
// Copies rather than symlinks: Vite's public dir copy and Docker's build
// context both treat symlinks inconsistently, and a copy makes the served
// bytes exactly what was built. public/ copies are gitignored. The repo's
// scripts/build-site.mjs fails if a copy differs from the repo's file.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(process.env.MV_REPO_ROOT || join(appDir, '..'));
const pub = join(appDir, 'public');

// Build outputs of the repo's own pipeline that the pages load: each topic's
// part of the concept graph (scripts/build-concepts-bundle.mjs), its quiz bank
// (scripts/build-quizzes-bundle.mjs) and changelog rows, and the libraries
// figure modules (js/figures/) import: JSXGraph, D3, Observable Plot and Three.js
// (scripts/build-vendor.mjs puts them there from the pins in scripts/package.json,
// the one place their versions live).
const topics = readdirSync(join(repoRoot, 'content')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const stories = readdirSync(join(repoRoot, 'stories')).filter((f) => f.endsWith('.json') && f !== 'schema.json').map((f) => f.slice(0, -5));
const { storyChangelog } = await import(pathToFileURL(join(repoRoot, 'scripts/lib/story-shell.mjs')).href);
const changelogs = [...topics, ...stories.map(storyChangelog)].map((t) => `changelogs/${t}.js`);
const quizzes = topics.map((t) => `quizzes/${t}.js`);
const concepts = topics.map((t) => `concepts/pages/${t}.js`);
// A story links concepts of every field, so it loads the whole graph.
const generated = [...concepts, 'concepts/bundle.js', ...quizzes, ...changelogs, 'vendor/jsxgraph/jsxgraphcore.mjs', 'vendor/jsxgraph/LICENSE.MIT',
  'vendor/d3/d3.min.js', 'vendor/d3/LICENSE', 'vendor/plot/plot.umd.min.js', 'vendor/plot/LICENSE',
  'vendor/three/three.mjs', 'vendor/three/LICENSE'];
const missing = generated.filter((f) => !existsSync(join(repoRoot, f)));
if (missing.length) {
  console.error(`sync-legacy-assets: missing ${missing.slice(0, 5).join(', ')}${missing.length > 5 ? ` and ${missing.length - 5} more` : ''} — run \`node scripts/rebuild.mjs --build-outputs\` at the repo root first.`);
  process.exit(1);
}

for (const dir of ['css', 'js', 'fonts', 'concepts', 'quizzes', 'changelogs', 'vendor']) rmSync(join(pub, dir), { recursive: true, force: true });
// fonts/ too: css/topic.css loads the body face from ../fonts/.
for (const dir of ['css', 'js', 'fonts']) cpSync(join(repoRoot, dir), join(pub, dir), { recursive: true });
for (const f of generated) {
  mkdirSync(dirname(join(pub, f)), { recursive: true });
  cpSync(join(repoRoot, f), join(pub, f));
}

const katex = join(appDir, 'node_modules', 'katex', 'dist');
const vendor = join(pub, 'vendor', 'katex');
mkdirSync(join(vendor, 'contrib'), { recursive: true });
cpSync(join(katex, 'katex.min.css'), join(vendor, 'katex.min.css'));
cpSync(join(katex, 'katex.min.js'), join(vendor, 'katex.min.js'));
cpSync(join(katex, 'contrib', 'auto-render.min.js'), join(vendor, 'contrib', 'auto-render.min.js'));
cpSync(join(katex, 'fonts'), join(vendor, 'fonts'), { recursive: true });

console.log(`sync-legacy-assets: copied css/, js/, fonts/, ${concepts.length} concept files, ${quizzes.length} quiz banks, ${changelogs.length} changelogs, the figure libraries and KaTeX into public/`);
