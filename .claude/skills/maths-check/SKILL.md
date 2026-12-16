---
name: maths-check
description: Check a topic page's mathematics against textbooks and correct it - claim the page, have the maths-checker agent read it, confirm each finding yourself, fix, merge, record. Use when asked to check, validate or audit the maths of one or more pages, or which pages have been checked.
---

`/maths-check <slug>…` checks those pages. `node scripts/maths-check.mjs` shows every page's state: unchecked, in progress, checked, or changed since its check.

Needs the `textbook-library` skill, which is on the owner's machine only. Without it, stop and say so: a check from memory is not a check.

## What is checked

Everything on the page that asserts mathematics: prose, definitions, theorems, proof sketches, examples, attributions; every quiz question, its key, its other options, hint and explanation; the concept blurbs; and what each figure says, draws or computes (title, hint, labels, readout). Not the automatic "See also" / "Used in" asides, and not how a figure looks.

## Verdicts

- **right**: true as a careful reader would take it.
- **wrong**: false as stated. A missing or wrong hypothesis, quantifiers in the wrong order, a converse that fails, an example that does not do what is claimed, a step that does not follow, a wrong value or sign, a quiz key that is wrong or not the only defensible one.
- **misleading**: defensible, but a careful reader would come away believing something false.
- **unsettled**: neither the books nor a derivation decided it.

Informality no careful reader would be misled by is right. So is a simplification the page says it is making. A convention that differs from a book's is right if the page is consistent with itself and with the pages it links to.

## Evidence

Each verdict rests on one of: a book page that was opened (author, title, theorem or section, printed page; say so if only the PDF page is known), a derivation or explicit counterexample written out in a line or two, or a recomputed value. Never memory alone. Before calling something wrong, try to defend it. Where a formula or hypothesis matters read the page image, not the OCR text; a book the library holds only as reflowed text has no page images, so cite its section and prefer another book. Each section's main statements are checked against a book; anything called wrong is, wherever a book treats it.

Book text stays out of the repository, PRs and issues: state the mathematics in your own words and cite. The same goes for the library's address, its tools' paths and its credentials.

## The checker's record

A folder per page, `maths-checks/<slug>/`, beside the main checkout (not in it, and not in a worktree): `git rev-parse --path-format=absolute --git-common-dir` ends in `<checkout>/.git`; the folder is `<checkout>/../maths-checks/<slug>`. It stays on this machine.

- `claims.csv`, columns `section,where,claim,verdict,source,note`, one row per claim or small group of like claims. `where` is a block index, a concept id with the question's tier and number, or a widget id. `source` is the citation, `derivation` or `recomputed`; `note` holds the reason and, for anything not right, the smallest wording that fixes it. What was skipped gets a row too, verdict `unsettled`, source `not checked`.
- Scripts used to recompute values.

## Steps

1. **Claim.** `node scripts/maths-check.mjs claim <slug>`. If it is taken, pick another page: never work on a page whose claim failed. Then make the worktree with the command it prints, and run `npm ci --prefix scripts` there.
2. **Check.** Start one `maths-checker` agent per page with the slug, the worktree and the record folder. If the session does not offer that agent, start a general one told to follow `.claude/agents/maths-checker.md`. Pages can run at the same time. The agents read; they do not edit.
3. **Confirm.** You, not the checker, for every row marked wrong or misleading: read the passage in its context, open the cited page image, redo the derivation, recompute the value. Drop what does not hold, and note it in the record. Then read the code of every figure and the options of every quiz question yourself, flagged or not: that is where the checker's misses have been.
4. **Fix.** The smallest change that makes it true. Your own new sentences get the same scrutiny: read them back as claims. Edit quiz banks as text, not through a JSON round trip, which reformats them. Look for the same statement elsewhere on the page, in its quiz and in its blurb. A fix to code other pages share (`js/`, a shared widget renderer) goes in its own PR, first. An automatic link (`data-auto-inline-link`) to the wrong concept comes back on every rebuild: list it in `audits/inline-links-blocklist.json`.
5. **Close what is open.** List every claim without evidence: rows marked `unsettled`, `not checked` or "standard", and figure code nobody read. Look each up, derive it or read it. Open an issue for each one that is left, and for a figure that needs a redesign rather than a correction. A PR's list of what was not covered is not a record: nobody reads it again.
6. **Verify.** `node scripts/rebuild.mjs`, then `--no-fix`, then `node scripts/test-browser-smoke.mjs --only <slug>`. Drive each figure you changed, through every preset, and look at it.
7. **Merge.** One PR per page, from its `maths/<slug>` branch. Body: counts by verdict; corrections resting on a book, each with its citation; corrections by derivation or recomputing; the issue number for each thing not covered. The squash commit's last paragraph holds the trailer, above the co-authors, with no blank line between:

   ```
   Maths-checked: <slug>
   ```

   A page with nothing to fix still needs a commit with the trailer (`git commit --allow-empty`, merged the same way). Delete the remote branch: it is the claim.
8. **Report** to the owner: what was wrong, worst first, in plain words; what was not covered; anything unsettled.

The page is done when every claim has a verdict, the fixes are on main with the trailer, anything unsettled has an issue, and `node scripts/maths-check.mjs` lists it as checked.
