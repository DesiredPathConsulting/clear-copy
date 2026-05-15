# CI enforcement runbook

The chat-side stats block is a soft check (Claude grading its own homework). Real enforcement requires a CI gate.

## Setup for a new project

1. Copy `tools/prose-check/` from this repo into your project's scripts directory.
2. Copy `tools/prose-check.mjs` (the CLI wrapper).
3. Add to `package.json`:
   ```json
   "scripts": {
     "prose-check": "node scripts/prose-check.mjs",
     "prose-check:test": "node --test scripts/prose-check/*.test.mjs"
   }
   ```
4. Add a `prose-check` job to your CI workflow that runs against changed `.md` files in your content collections. Start in WARN_ONLY=1 mode for a two-week calibration soak.
5. After the soak, if the script flags genuine AI-flavored content reliably and does not false-positive on legitimate prose, drop WARN_ONLY=1.

## CLI modes

- Default: full per-file stats block. Right for one or two files at a time.
- `--triage`: one line per file (score, verdict tag, top 3 deductions), sorted worst-first. PASS files omitted. Right for batch reviews of >5 files.
- `--diff`: per-file offending spans only (long sentences, prep chains, vocab, hedges). Skips the stats block. Right when fixing issues a triage pass surfaced.

`--triage` and `--diff` are mutually exclusive.

## Per-project tuning

This repo ships `corpus.mjs` as a null stub. The verdict logic does not depend on it; it powers an optional sidebar (set `INCLUDE_CORPUS=1`) that compares draft stats to a reference distribution. To enable, build your own corpus following `references/corpus-construction.md` and replace the stub. The two built-in registers (legal, marketing) cover most use cases without a corpus; add a third register in `thresholds.mjs` if your content is meaningfully different.

## Frontmatter escape hatch

Any markdown file with `prose_check: skip` in YAML frontmatter is skipped. Use this for:
- Privacy, Terms, DMCA, disclaimers
- Citation-heavy reference pages where structural uniformity is correct
- State opinion summaries (legal-format prose lacks variance by design)
- Auto-generated content (sitemaps, release notes)

## Known limitations

- The current corpus has weak Flesch separation (analytical prose is naturally low-Flesch). Treat Flesch as a weak signal.
- Citation-heavy legal pages reliably trip mechanical flags (prep chains in citations, repeated parallel structure). Either set `prose_check: skip` on such collections or expand the abstract-noun stop-list.
- AI samples in the corpus were Claude-as-default-AI; real AI-flagged content may have different statistical fingerprints.
