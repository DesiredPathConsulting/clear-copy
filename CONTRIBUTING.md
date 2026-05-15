# Contributing

This is a small, opinionated tool. Contributions are welcome; some kinds land more reliably than others.

## Most valuable

**New AI-tell entries** for the vocabulary blocklist (`tools/prose-check/aivocab.mjs`). Include a recent example of the pattern in the wild (a public URL or a quoted sentence) and a short note on why it's a tell rather than legitimate usage. Items already covered by another category (signpost, trope, attribution) should go in that category, not vocab.

**New registers.** Adding a third register (operator-voice, technical-documentation, conversational, academic-non-legal, etc.) needs threshold values calibrated against a target corpus. Follow `skills/clear-copy/references/corpus-construction.md` to build the corpus, then submit:

1. A new threshold block in `tools/prose-check/thresholds.mjs`.
2. An entry in the `REGISTERS` map.
3. A short writeup of the calibration evidence (the human / AI distribution ranges you observed) in the PR body. The writeup matters more than the threshold values; it tells the next reviewer whether the register is sound.

**False-positive reports.** Open an issue with a representative passage and the score it produced. Note your judgment of why it should have passed. The skill is calibrated against a corpus; if your register isn't covered, the right fix is usually a new register, not loosening a rule.

## Less likely to land

**Changes to the universal scoring formula** (`tools/prose-check/decision.mjs`). The deduction multipliers are set; rebalancing them ripples across both registers and any third register downstream contributors have added. If you think a multiplier is wrong, open an issue first with the evidence rather than opening a PR.

**Changes to the universal hedge or mechanical-flag rules.** These are register-agnostic by design. Adding a new mechanical flag is a real change; please open an issue first.

**Adding dependencies.** The tool is intentionally zero-dependency. PRs that add npm packages will likely be declined.

## Testing

```bash
node --test tools/prose-check/*.test.mjs
```

New rules should ship with a fixture in `tools/prose-check/fixtures/` and a test that verifies the rule fires (or doesn't) on the fixture.

## Style

No em dashes anywhere in the codebase, including docs and PR descriptions. Use commas, colons, parentheses, periods. The em dash is the most reliable AI-texture tell in shipped writing; the tool exists in part because of that.

## License

By contributing, you agree your contributions are licensed under Apache-2.0, the same as the rest of the repo.
