# Stats compute reference

Algorithm reference for the metrics computed by clear-copy.

## Sentence segmentation

Split on sentence-ending punctuation followed by whitespace and an uppercase letter. Maintain a list of common abbreviations (Mr., Dr., e.g., i.e., U.S., Fla., Tex., N.C., op., no., etc.) that do NOT terminate a sentence. Numeric tokens like "24-1" (opinion citation) also do not terminate.

## Word count

Split on whitespace; count tokens that contain at least one alphanumeric character.

## Syllable count (heuristic)

For a word w:
1. Lowercase, strip non-letters.
2. If length <= 3, return 1.
3. Strip a trailing silent 'e' unconditionally.
4. Count vowel groups via /[aeiouy]+/g. Treat 'ia' and 'io' as 2-syllable diphthongs (necessary for "compliance"=3, "beautiful"=3).
5. Return max(1, count).

This is a heuristic with +/-2 syllable error per word. Acceptable for Flesch since the formula tolerates noise across a paragraph.

## Flesch reading ease

`206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)`

Higher = easier. General-adult target is roughly 55-75, but sophisticated analytical prose runs lower (Paul Graham essays median ~9 in the bake-off corpus). Treat Flesch as a weak signal in this skill.

## Sentence-length stdev

Sample standard deviation (n-1 denominator) of word counts per sentence. The load-bearing engagement metric.

## Paragraph-length stdev

Same formula applied to sentence counts per paragraph.

## Hedge regex (universal list, excludes legal disclaimer hedges)

See SKILL.md for the list. Detected anywhere on a line for free-form hedges; sentence-start only for "moreover/furthermore/additionally".

## Opener pattern buckets

Classify each sentence's opener into one of: PRONOUN+VERB, DET+NOUN, WHEN/IF+CLAUSE, PARTICIPLE, PREPOSITIONAL, OTHER. Use lookup tables for pronouns, determiners, prepositions, and subordinators.

## Repeated-shape runs

Find runs of 3+ consecutive sentences in the same opener bucket.

## Abstract-noun ratio

Count words ending in `-tion`, `-ment`, `-ity`, `-ness`, `-ance`, `-ence` per 100 words. Stop-list common false positives (fence, defense, science, audience, silence, license, absence, sentence).

## Mechanical flags

- Long sentence: any sentence > 35 words.
- Prep chain: any sentence with >=3 prepositions inside any 9-token window.

## Vocab and phrasing flags

- AI vocabulary single-word match (delve, testament, enduring, intricate, tapestry, pivotal, vibrant, underscore (verb), showcase (verb), garner, foster (verb), groundbreaking, nestled, breathtaking, transformative, game-changing/game-changer, streamline (verb), synergy, holistic, multifaceted, thought-leader/thought leadership, elevate (verb), utilize (verb), realm, plus the project cliche list).
- Copula-avoidance phrase match: `(serves|stands|functions) as (a|an|the)`, plus narrower `marks a [adj] (moment|shift|turning point|chapter|era)` and `represents a (shift|move|step|turning point|departure|paradigm)`.
- Vague-attribution phrase match: `experts (believe|argue|note|say|contend)`, `industry (observers|experts|analysts)`, `observers (have noted|note|noted)`, `(some|many)? critics (argue|contend|note|say)`, etc.
- Knowledge-cutoff disclaimer: `(as of|up to) my last (training|update|knowledge)`, `specific details (are limited|are scarce)`, `based on (the)? available information`, `readily available sources`.
- Generic positive conclusion: `the future (looks|is) bright`, `exciting times (lie ahead|are ahead|await)`, `(major|significant)? step in the right direction`, `journey (toward|towards) excellence`.
- Persuasive trope: `the real question is`, `at its core,`, `what really matters`, `the deeper (issue|truth|question)`, `the heart of the matter`, `it's important to note that` (distinct from the load-bearing `it's important to`), `the truth is,` as filler opener, `here's what nobody tells you`, `not only X but also Y`.
- Signposting: `let'?s dive (in|into)`, `let'?s explore`, `let'?s break (this|it) down`, `here'?s what you need to know`, `without further ado`, `in summary,`, `here's a breakdown`, `below is (a|an|the) [adj]? (breakdown|overview|summary|list|guide|table)`.
- Curly-quote count: occurrences of U+2018, U+2019, U+201C, U+201D anywhere in the body.

Each pattern is high-precision (low FP rate). Lower-precision patterns (negative parallelisms, -ing tacking, false ranges) live in SKILL.md drafting guidance only — they're hard to regex without flooding legal/citation-heavy prose with false positives.

## Scoring formula

A draft starts at 100 points. Each rule deducts. Final score is clamped to [0, 100]. The implementation is in `prose-check/decision.mjs`; thresholds in `prose-check/thresholds.mjs`.

### Deductions (universal across registers)

| Rule | Penalty | Trigger |
|---|---|---|
| sentStdev-low (fail) | -10 | sentence-length stdev < STDEV_LOW_FAIL |
| sentStdev-low (warn) | -5 | STDEV_LOW_FAIL <= stdev < STDEV_LOW_WARN |
| sentMean-high (fail) | -8 | mean sentence length > MEAN_HIGH_FAIL |
| sentMean-high (warn) | -3 | MEAN_HIGH_WARN < mean <= MEAN_HIGH_FAIL |
| sentMean-low | -3 | mean < MEAN_LOW |
| long-sentences | -2 per | any sentence > 35 words |
| prep-chains | -1 per | >= 3 prepositions in any 9-token window |
| hedges | -3 per hit | hedge blocklist match |
| repeated-shape | -2 per sentence in run | 3+ consecutive sentences in same opener bucket (excludes OTHER); capped at 5 sentences per run |
| opener-variance | -5 | > 2 of first 5 sentences share an opener bucket |
| abstract-ratio (extreme) | -15 | abstract-noun ratio > ABSTRACT_HIGH_EXTREME |
| abstract-ratio (fail) | -5 | > ABSTRACT_HIGH_FAIL |
| abstract-ratio (warn) | -2 | > ABSTRACT_HIGH_WARN |
| flesch-extreme | -8 | Flesch < FLESCH_EXTREME (regardless of body length) |
| flesch-low | -3 | body word count > BODY_FLESCH_MIN AND Flesch < FLESCH_LOW |
| vocab | -1 per hit, cap -10 | AI-vocabulary or phrase blocklist match |
| curly-quotes | -1 per, cap -3 | curly quote characters present |
| paraStdev-low | -3 | >= 3 paragraphs AND paragraph-length stdev < 0.5 |

### Verdict tiers

- PASS: score >= PASS_MIN (75)
- WARN: WARN_MIN (50) <= score < 75
- FAIL: score < 50

Exit code maps directly: 0 / 1 / 2.

### Register thresholds

The deduction multipliers above are universal. The values they compare against differ by register. The legal register tolerates long sentences and dense citations; the marketing register does not.

| Threshold | Legal | Marketing |
|---|---|---|
| STDEV_LOW_FAIL | 4.0 | 4.0 |
| STDEV_LOW_WARN | 6.0 | 6.0 |
| MEAN_HIGH_FAIL | 24 | 22 |
| MEAN_HIGH_WARN | 22 | 18 |
| MEAN_LOW | 10 | 7 |
| FLESCH_LOW | 30 | 40 |
| FLESCH_EXTREME | -10 | -10 |
| BODY_FLESCH_MIN | 200 | 200 |
| ABSTRACT_HIGH_EXTREME | 15 | 12 |
| ABSTRACT_HIGH_FAIL | 7 | 6 |
| ABSTRACT_HIGH_WARN | 5 | 4 |
| PASS_MIN | 75 | 75 |
| WARN_MIN | 50 | 50 |

To add a third register (e.g., operator-voice for owner-founder prose, technical for developer-doc prose), copy one of the threshold blocks, retune against a target corpus, and register the entry in `thresholds.mjs`.

## Reference implementation

A working JavaScript implementation lives at `tools/prose-check/` in this repo, with the CLI wrapper at `tools/prose-check.mjs`. To adopt the skill in another project, copy both into that project's scripts directory. See `ci-enforcement.md` for setup.
