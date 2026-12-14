# Charis SIL — the text face of topic pages

Charis SIL is SIL International's open build of Matthew Carter's Charter (1987), a serif drawn to keep its shape on coarse output. Topic pages set prose, the top bar, the contents rail and captions in it; headings use Computer Modern (KaTeX_Main, which KaTeX already loads for the mathematics). The `@font-face` rules are in [`css/topic.css`](../../css/topic.css).

| File | Contents | Bytes |
|---|---|---|
| `charis-sil-latin-400-normal.woff2` | regular, Latin (Basic Latin, Latin-1, general punctuation) | 22,576 |
| `charis-sil-latin-400-italic.woff2` | italic, Latin | 23,776 |
| `charis-sil-latin-700-normal.woff2` | bold, Latin | 22,344 |
| `charis-sil-latin-700-italic.woff2` | bold italic, Latin | 24,144 |
| `charis-sil-latin-ext-400-normal.woff2` | regular, U+0100–017F and U+0218–021B (accented names: Čech, Erdős, Łojasiewicz) | 10,896 |
| `charis-sil-latin-ext-400-italic.woff2` | italic, same range | 11,580 |
| `charis-sil-latin-ext-700-normal.woff2` | bold, same range | 10,932 |
| `charis-sil-latin-ext-700-italic.woff2` | bold italic, same range | 12,020 |

A browser fetches a file only when the page uses its style and range (`unicode-range`), so a typical page loads the regular, italic and bold Latin files: 68.7 KB. A page with an accented name adds about 11 KB per style it appears in.

**Source.** The npm package `@fontsource/charis-sil` version 5.3.1 (Fontsource, built from the Google Fonts copy of Charis SIL, `metadata.json` version v2, last modified 2025-05-30). The four Latin files are copied unchanged from its `files/` directory. The four `latin-ext` files are subsets of that package's `latin-ext` files, made with fontTools 4.46.0:

```bash
pyftsubset charis-sil-latin-ext-<style>.woff2 --unicodes="U+0100-017F,U+0218-021B" \
  --flavor=woff2 --layout-features='*' --output-file=charis-sil-latin-ext-<style>.woff2
```

**Licence.** SIL Open Font License 1.1, copyright (c) 1997–2022 SIL International; the full text is in [`OFL.txt`](./OFL.txt). The OFL allows the fonts to be bundled and served with the site; the copyright notice it ships with declares no Reserved Font Name, so the subsets keep the family name.
