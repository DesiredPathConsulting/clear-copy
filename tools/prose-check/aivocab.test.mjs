import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vocabHits, curlyQuoteCount } from './aivocab.mjs';

test('vocabHits: catches "delve" in any conjugation', () => {
  assert.equal(vocabHits('Let us delve into this.').length, 1);
  assert.equal(vocabHits('She delves into the data.').length, 1);
  assert.equal(vocabHits('Delving deeper, we find...').length, 1);
});

test('vocabHits: catches AI-era vocabulary', () => {
  const text = 'The pivotal moment underscores the enduring testament to vibrant collaboration.';
  const hits = vocabHits(text);
  // pivotal, underscores, enduring, testament, vibrant = 5 hits
  assert.equal(hits.length, 5);
  const names = hits.map((h) => h.name).sort();
  assert.deepEqual(names, ['enduring', 'pivotal', 'testament', 'underscore', 'vibrant']);
});

test('vocabHits: catches project-specific cliche blocklist', () => {
  const text = 'Our seamless solution leverages best-in-class technology to empower firms.';
  const hits = vocabHits(text);
  const names = hits.map((h) => h.name).sort();
  assert.ok(names.includes('seamless'));
  assert.ok(names.includes('leverage'));
  assert.ok(names.includes('best-in-class'));
  assert.ok(names.includes('empower'));
});

test('vocabHits: catches copula avoidance', () => {
  const text = 'The opinion serves as a reminder. The order stands as the leading authority.';
  const hits = vocabHits(text);
  const copulaHits = hits.filter((h) => h.category === 'copula');
  assert.equal(copulaHits.length, 2);
});

test('vocabHits: does NOT catch literal "marks" in past tense', () => {
  const text = 'The clerk marks the document as filed.';
  const hits = vocabHits(text);
  const copulaHits = hits.filter((h) => h.category === 'copula');
  // "marks the document as filed" is not "marks the X moment/shift/etc."
  assert.equal(copulaHits.length, 0);
});

test('vocabHits: catches "marks a pivotal moment" pattern', () => {
  const text = 'The order marks a pivotal moment in regulation.';
  const hits = vocabHits(text);
  const copulaHits = hits.filter((h) => h.category === 'copula');
  assert.equal(copulaHits.length, 1);
});

test('vocabHits: catches vague attribution', () => {
  const text = 'Experts believe the rule will change. Industry observers have noted concerns.';
  const hits = vocabHits(text);
  const attributionHits = hits.filter((h) => h.category === 'attribution');
  // Three: "experts believe", "industry observers", "observers have noted".
  // The second sentence intentionally trips two patterns; double-firing is
  // the desired behavior since each phrase is independently a tell.
  assert.equal(attributionHits.length, 3);
});

test('vocabHits: catches knowledge-cutoff disclaimers', () => {
  const text = 'As of my last training, this rule was pending. Based on available information, it has now passed.';
  const hits = vocabHits(text);
  const cutoffHits = hits.filter((h) => h.category === 'cutoff');
  assert.equal(cutoffHits.length, 2);
});

test('vocabHits: catches generic positive conclusions', () => {
  const text = 'The future looks bright. This is a major step in the right direction.';
  const hits = vocabHits(text);
  const positiveHits = hits.filter((h) => h.category === 'positive');
  assert.equal(positiveHits.length, 2);
});

test('vocabHits: catches persuasive authority tropes', () => {
  const text = 'At its core, what really matters is judgment.';
  const hits = vocabHits(text);
  const tropeHits = hits.filter((h) => h.category === 'trope');
  assert.equal(tropeHits.length, 2);
});

test('vocabHits: catches signposting', () => {
  const text = "Let's dive into the data. Here's what you need to know.";
  const hits = vocabHits(text);
  const signpostHits = hits.filter((h) => h.category === 'signpost');
  assert.equal(signpostHits.length, 2);
});

test('vocabHits: returns line numbers', () => {
  const text = 'Line one is fine.\nLine two has a pivotal moment.';
  const hits = vocabHits(text);
  assert.equal(hits[0].line, 2);
});

test('vocabHits: empty for clean prose', () => {
  const text = 'The court ruled today. The opinion is binding on the parties.';
  assert.deepEqual(vocabHits(text), []);
});

test('vocabHits: case-insensitive', () => {
  assert.equal(vocabHits('PIVOTAL moment').length, 1);
  assert.equal(vocabHits('Pivotal Moment').length, 1);
});

test('curlyQuoteCount: counts smart double quotes', () => {
  // “ and ” = curly opening/closing double quotes
  const text = 'He said “the project is on track”';
  assert.equal(curlyQuoteCount(text), 2);
});

test('curlyQuoteCount: counts smart single quote (apostrophe)', () => {
  // ’ = curly apostrophe
  const text = 'It’s the firm’s policy';
  assert.equal(curlyQuoteCount(text), 2);
});

test('curlyQuoteCount: zero for straight quotes', () => {
  assert.equal(curlyQuoteCount('He said "the project is on track"'), 0);
  assert.equal(curlyQuoteCount("It's a test"), 0);
});

test('vocabHits: catches new vocab additions', () => {
  const text = 'This transformative, holistic approach will streamline workflows and elevate outcomes.';
  const hits = vocabHits(text).filter((h) => h.category === 'vocab');
  const names = hits.map((h) => h.name).sort();
  assert.ok(names.includes('transformative'));
  assert.ok(names.includes('holistic'));
  assert.ok(names.includes('streamline'));
  assert.ok(names.includes('elevate'));
});

test('vocabHits: catches "game-changing" and "game changer"', () => {
  assert.equal(vocabHits('A game-changing development.').filter((h) => h.name === 'game-changing').length, 1);
  assert.equal(vocabHits('This is a game changer.').filter((h) => h.name === 'game-changing').length, 1);
});

test('vocabHits: catches "thought leader" with hyphen or space', () => {
  assert.equal(vocabHits('She is a thought leader.').filter((h) => h.name === 'thought-leader').length, 1);
  assert.equal(vocabHits('Thought-leadership content.').filter((h) => h.name === 'thought-leader').length, 1);
});

test('vocabHits: catches "utilize" forms', () => {
  assert.equal(vocabHits('Firms utilize AI tools.').filter((h) => h.name === 'utilize').length, 1);
  assert.equal(vocabHits('Utilization is high.').filter((h) => h.name === 'utilize').length, 1);
});

test('vocabHits: catches "realm" but not "realms" pluralization issues', () => {
  assert.equal(vocabHits('In the realm of compliance.').filter((h) => h.name === 'realm').length, 1);
});

test('vocabHits: catches list-pivot signposts', () => {
  const text = 'In summary, here are the steps. Below is a breakdown of the rules. Here\'s a breakdown of what changed.';
  const hits = vocabHits(text).filter((h) => h.category === 'signpost');
  const names = hits.map((h) => h.name).sort();
  assert.ok(names.includes('in-summary'));
  assert.ok(names.includes('below-is-list'));
  assert.ok(names.includes('heres-a-breakdown'));
});

test('vocabHits: catches "It\'s important to note that" but not "It\'s important to" alone', () => {
  // Long form is a hedge tell.
  const longForm = "It's important to note that the rule is non-binding.";
  const longHits = vocabHits(longForm).filter((h) => h.name === 'important-to-note');
  assert.equal(longHits.length, 1);

  // Short form (without "note that") is load-bearing legal-disclaimer language
  // and must NOT trip this pattern.
  const shortForm = 'It is important to consult a licensed attorney in your state.';
  const shortHits = vocabHits(shortForm).filter((h) => h.name === 'important-to-note');
  assert.equal(shortHits.length, 0);
});

test('vocabHits: catches "The truth is," as filler opener', () => {
  const text = 'The truth is, most firms have no AI policy.';
  const hits = vocabHits(text).filter((h) => h.name === 'the-truth-is');
  assert.equal(hits.length, 1);
});

test('vocabHits: does NOT catch "the truth is" mid-sentence without comma', () => {
  // The pattern requires either start-of-line or sentence-end before, AND a
  // trailing comma. Mid-sentence usage like "we know the truth is hard" should not fire.
  const text = 'We know the truth is hard to accept.';
  const hits = vocabHits(text).filter((h) => h.name === 'the-truth-is');
  assert.equal(hits.length, 0);
});

test('vocabHits: catches "Here\'s what nobody tells you"', () => {
  const text = "Here's what nobody tells you about ethics opinions.";
  const hits = vocabHits(text).filter((h) => h.name === 'nobody-tells-you');
  assert.equal(hits.length, 1);
});

test('vocabHits: catches "not only X but also Y" parallelism', () => {
  const text = "It's not only fast but also reliable.";
  const hits = vocabHits(text).filter((h) => h.name === 'not-only-but-also');
  assert.equal(hits.length, 1);
});

test('vocabHits: "not only ... but also" does NOT span across sentences', () => {
  // Period in the gap should prevent the match (false-positive guard).
  const text = 'It is not only relevant. But also urgent for the firm.';
  const hits = vocabHits(text).filter((h) => h.name === 'not-only-but-also');
  assert.equal(hits.length, 0);
});

test('vocabHits: each pattern matches at most once per line', () => {
  // Confirm we use .match() not .matchAll() to avoid double-counting in the
  // same line. (Different patterns hitting the same line is fine.)
  const text = 'pivotal pivotal pivotal moments';
  const hits = vocabHits(text);
  const pivotalHits = hits.filter((h) => h.name === 'pivotal');
  assert.equal(pivotalHits.length, 1);
});

import { analyze } from './index.mjs';
import { scoreText } from './decision.mjs';

test('analyze: surfaces vocabHits and curlyQuotes', () => {
  const text = 'The pivotal moment serves as a testament. He said “done”.';
  const stats = analyze(text);
  assert.ok(stats.vocabHits.length >= 3, `expected >=3 vocab hits, got ${stats.vocabHits.length}`);
  assert.equal(stats.curlyQuotes, 2);
});

test('scoreText: deducts for vocab hits, capped at -10', () => {
  const stats = {
    sentenceCount: 10, paragraphCount: 3, sentMean: 15, sentStdev: 7.0,
    paraMean: 3, paraStdev: 1.2, flesch: 55, abstractRatio: 3.0,
    hedgeHits: [], longSentences: [], prepChains: [], repeatedShapeRuns: [],
    openerVariance: { flagged: false, bucket: null, count: 0 },
    vocabHits: Array.from({ length: 20 }, (_, i) => ({
      name: 'pivotal', category: 'vocab', phrase: 'pivotal', line: i + 1,
    })),
    curlyQuotes: 0,
  };
  const result = scoreText(stats);
  // 20 vocab hits would be -20 raw, capped at -10. So score = 90.
  assert.equal(result.score, 90);
});

test('scoreText: deducts for curly quotes, capped at -3', () => {
  const stats = {
    sentenceCount: 10, paragraphCount: 3, sentMean: 15, sentStdev: 7.0,
    paraMean: 3, paraStdev: 1.2, flesch: 55, abstractRatio: 3.0,
    hedgeHits: [], longSentences: [], prepChains: [], repeatedShapeRuns: [],
    openerVariance: { flagged: false, bucket: null, count: 0 },
    vocabHits: [],
    curlyQuotes: 10,
  };
  const result = scoreText(stats);
  // 10 curly quotes raw would be -10, capped at -3. So score = 97.
  assert.equal(result.score, 97);
});

test('scoreText: no deduction when vocab/curly absent', () => {
  const stats = {
    sentenceCount: 10, paragraphCount: 3, sentMean: 15, sentStdev: 7.0,
    paraMean: 3, paraStdev: 1.2, flesch: 55, abstractRatio: 3.0,
    hedgeHits: [], longSentences: [], prepChains: [], repeatedShapeRuns: [],
    openerVariance: { flagged: false, bucket: null, count: 0 },
    vocabHits: [],
    curlyQuotes: 0,
  };
  const result = scoreText(stats);
  assert.equal(result.score, 100);
});
