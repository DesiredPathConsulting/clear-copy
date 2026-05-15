# Corpus construction

The default `clear-copy-marketing` register is calibrated for DTC-consultant landing-page and founder-letter prose. The optional `INCLUDE_CORPUS=1` sidebar can compare a draft's distribution against a reference corpus, and a new register (operator, technical, journalism, etc.) needs its own thresholds. Both depend on a corpus.

This doc explains how to build one. The repo intentionally ships `corpus.mjs` as a null stub so users can construct corpora that match their target voice rather than the maintainer's.

## When you need a corpus

You don't always. The two built-in registers (`legal`, `marketing`) cover most use cases. Build a corpus when:

1. You want the `INCLUDE_CORPUS=1` sidebar to surface concrete numeric deltas between your draft and human-written reference prose.
2. You're adding a new register because the existing two don't fit your content (e.g., owner-operator voice, technical documentation, conversational newsletter).
3. You're skeptical of the default thresholds and want to retune them empirically.

## Sample selection

A working corpus needs roughly 12 to 15 samples per side (human and AI), each ~500 to 2000 words. Bias the selection toward the kind of prose you actually want to produce.

### Human samples

- **Pick named authors known for the target voice.** Generic content sites pollute the distribution. Specific writers with strong voices give cleaner signal.
- **Recent matters more than canonical.** Aim for material from the last 2-3 years. Writing styles drift; a 1990s essay corpus calibrates against a register that isn't current.
- **Avoid co-authored institutional content where you can.** Bylined essays from named authors carry voice more reliably than committee-edited pages.
- **Avoid AI contamination.** Don't sample from sources that began publishing AI-assisted content after ~2023. If you can't verify, pick from authors known to write personally.
- **Match length to the kind of prose you score.** If you'll score landing pages, sample landing pages; if you'll score essays, sample essays. Scoring 5000-word essays against a corpus of 200-word hero blocks produces nonsense.

### AI samples

- **Use the same model and prompt style you're worried about.** If your team uses Claude with no system prompt for first drafts, sample that. If GPT-4 with a "write like an expert" prompt, sample that.
- **Don't humanize the samples first.** The point is to capture the *default* statistical fingerprint that detectors flag.
- **Match length and topic** to the human samples. Otherwise length and topic confound the comparison.

## What to compute per sample

For each sample, compute the same stats the tool produces in its `analyze()` call:

- `sentMean`, `sentStdev` (sentence-length distribution)
- `paraStdev` (paragraph-length distribution)
- `flesch` (reading ease)
- `abstractRatio` (abstract nouns per 100 words)
- Hedge regex hit count
- AI vocab hit count

Aggregate to min/max/median per stat, separately for human and AI. The corpus file stores those aggregates, not the raw samples.

## Corpus file shape

`corpus.mjs` exports a single `CORPUS` object the optional sidebar consumes:

```js
export const CORPUS = {
  generatedAt: '2026-MM-DD',
  human: {
    sentMean: { min: 8, max: 15, median: 11 },
    sentStdev: { min: 5, max: 12, median: 8 },
    paraStdev: { min: 0.8, max: 2.5, median: 1.4 },
    abstractRatio: { min: 1, max: 4, median: 2.5 },
    flesch: { min: 50, max: 75, median: 62 },
  },
  ai: {
    sentMean: { min: 14, max: 22, median: 18 },
    sentStdev: { min: 4, max: 8, median: 6 },
    paraStdev: { min: 0.9, max: 1.4, median: 1.1 },
    abstractRatio: { min: 4, max: 8, median: 6 },
    flesch: { min: 40, max: 55, median: 48 },
  },
};
```

Replace the null stub at `tools/prose-check/corpus.mjs` with your version.

## Calibrating a new register

The corpus tells you where to set thresholds. Workflow:

1. Score 10 to 15 pieces of prose you *want* to publish (your own past work, or human writers you'd be flattered to be confused for). Note the sentMean, sentStdev, abstractRatio, Flesch ranges.
2. Score 10 to 15 pieces of AI-generated prose in the same genre. Note the same ranges.
3. The legitimate threshold sits between the two distributions. Where they overlap, the metric is weak in this register and should not gate.
4. Add a threshold block to `tools/prose-check/thresholds.mjs` mirroring the existing two, with values informed by step 3.
5. Register the new entry in the `REGISTERS` map at the bottom of `thresholds.mjs`.
6. Call with `--register=<name>`.

## Hygiene

- **Refresh every 6 months.** Both AI defaults and human writing trends drift.
- **Version the corpus.** A change in the corpus changes scoring behavior. Tag the corpus revision in `generatedAt` and note it in any CI changelog.
- **Don't publish proprietary samples.** Corpora calibrated against private writing (client work, internal docs, paywalled content) should stay local. The aggregated stats in `corpus.mjs` are fine to ship; the source samples may not be.
