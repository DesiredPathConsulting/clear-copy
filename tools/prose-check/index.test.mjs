import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from './index.mjs';
import { segmentSentences, segmentParagraphs } from './segment.mjs';

test('analyze is exported', () => {
  assert.equal(typeof analyze, 'function');
});

test('segmentSentences: basic three sentences', () => {
  const out = segmentSentences('First. Second! Third?');
  assert.deepEqual(out, ['First.', 'Second!', 'Third?']);
});

test('segmentSentences: handles common abbreviations', () => {
  const out = segmentSentences('Mr. Smith filed in U.S. District Court. He won.');
  assert.equal(out.length, 2);
  assert.match(out[0], /Mr\. Smith/);
});

test('segmentSentences: handles e.g. and i.e.', () => {
  const out = segmentSentences('Some states (e.g., Florida) require disclosure. Others do not.');
  assert.equal(out.length, 2);
});

test('segmentSentences: handles opinion citations', () => {
  const out = segmentSentences('Florida Bar Op. 24-1 (Jan. 2024) addresses this. The opinion is non-binding.');
  assert.equal(out.length, 2);
});

test('segmentSentences: ignores leading/trailing whitespace', () => {
  const out = segmentSentences('   First.    Second.   ');
  assert.deepEqual(out, ['First.', 'Second.']);
});

test('segmentParagraphs: splits on blank lines', () => {
  const out = segmentParagraphs('Para one.\n\nPara two with two sentences. Yes.\n\nPara three.');
  assert.equal(out.length, 3);
});

test('segmentSentences: blank-line breaks split unterminated runs', () => {
  // Headings and list items often lack terminal punctuation. Without
  // paragraph-aware segmentation they would collapse into one mega-sentence.
  const text = 'A heading\n\nFirst body sentence.\n\nAnother heading\n\nSecond body sentence.';
  const out = segmentSentences(text);
  assert.equal(out.length, 4);
});

test('segmentSentences: drops URL-only paragraphs', () => {
  const text = 'Endpoints below.\n\nhttps://example.com/data/cases.csv\n\n/data/cases.json\n\nNotes follow.';
  const out = segmentSentences(text);
  assert.equal(out.length, 2);
  assert.deepEqual(out, ['Endpoints below.', 'Notes follow.']);
});

test('segmentSentences: drops mailto-only paragraphs', () => {
  const text = 'Contact info follows.\n\nmailto:test@example.com\n\nAnother line.';
  const out = segmentSentences(text);
  assert.deepEqual(out, ['Contact info follows.', 'Another line.']);
});

test('segmentSentences: keeps URLs that appear inline in prose', () => {
  // URLs inside a sentence remain part of the sentence; only stand-alone
  // URL paragraphs get dropped.
  const text = 'See https://example.com/cases for the full list.';
  const out = segmentSentences(text);
  assert.equal(out.length, 1);
  assert.match(out[0], /See https/);
});

import { wordCount, syllableCount, fleschReadingEase } from './readability.mjs';

test('wordCount: simple sentence', () => {
  assert.equal(wordCount('The quick brown fox jumps.'), 5);
});

test('wordCount: handles punctuation and contractions', () => {
  assert.equal(wordCount("It's a test, isn't it?"), 5);
});

test('syllableCount: monosyllabic words', () => {
  assert.equal(syllableCount('cat'), 1);
  assert.equal(syllableCount('the'), 1);
});

test('syllableCount: multi-syllabic words', () => {
  assert.equal(syllableCount('compliance'), 3);
  assert.equal(syllableCount('beautiful'), 3);
});

test('syllableCount: silent trailing e', () => {
  assert.equal(syllableCount('case'), 1);
  assert.equal(syllableCount('rule'), 1);
});

test('fleschReadingEase: well-known easy text', () => {
  const score = fleschReadingEase('The cat sat on the mat. The dog ran.');
  assert.ok(score > 90, `expected >90, got ${score}`);
});

test('fleschReadingEase: well-known hard text', () => {
  const score = fleschReadingEase(
    'The institutional ramifications of the regulatory transformation necessitate comprehensive reconsideration.'
  );
  assert.ok(score < 30, `expected <30, got ${score}`);
});

import { sentenceLengthStats, paragraphLengthStats } from './variance.mjs';

test('sentenceLengthStats: uniform short sentences', () => {
  const sentences = ['One two.', 'Three four.', 'Five six.', 'Seven eight.', 'Nine ten.'];
  const s = sentenceLengthStats(sentences);
  assert.equal(s.mean, 2);
  assert.equal(s.stdev, 0);
});

test('sentenceLengthStats: mixed lengths', () => {
  const sentences = ['One.', 'Two three four five six.'];
  const s = sentenceLengthStats(sentences);
  assert.equal(s.mean, 3);
  assert.ok(s.stdev > 2 && s.stdev < 3);
});

test('paragraphLengthStats: counts sentences per paragraph', () => {
  const paragraphs = [
    'One. Two. Three.',
    'Four. Five.',
    'Six. Seven. Eight. Nine.'
  ];
  const s = paragraphLengthStats(paragraphs);
  assert.equal(s.mean, 3);
  assert.ok(s.stdev >= 0.8 && s.stdev <= 1.0);
});

import { hedgeHits } from './hedges.mjs';

test('hedgeHits: catches universal hedges', () => {
  const text = "In today's regulatory landscape, firms must adapt. It's worth noting that compliance is hard.";
  const hits = hedgeHits(text);
  assert.equal(hits.length, 2);
  assert.match(hits[0].phrase, /landscape/i);
  assert.match(hits[1].phrase, /worth noting/i);
});

test('hedgeHits: NOT-includes "It is important to" (legal disclaimer)', () => {
  const text = 'It is important to consult a licensed attorney in your state.';
  const hits = hedgeHits(text);
  assert.equal(hits.length, 0);
});

test('hedgeHits: catches "When it comes to"', () => {
  const text = 'When it comes to AI governance, documentation matters.';
  const hits = hedgeHits(text);
  assert.equal(hits.length, 1);
});

test('hedgeHits: catches sentence-opener "Moreover"', () => {
  const text = 'The rule applies broadly. Moreover, it lacks an exception clause.';
  const hits = hedgeHits(text);
  assert.equal(hits.length, 1);
  assert.match(hits[0].phrase, /^moreover/i);
});

test('hedgeHits: does NOT catch "moreover" mid-sentence', () => {
  const text = 'The rule, moreover, lacks an exception.';
  const hits = hedgeHits(text);
  assert.equal(hits.length, 0);
});

test('hedgeHits: returns line numbers', () => {
  const text = 'Line one is fine.\nWhen it comes to line two, it has a hedge.';
  const hits = hedgeHits(text);
  assert.equal(hits[0].line, 2);
});

import { classifyOpener, openerVarianceFlag, repeatedShapeRuns } from './openers.mjs';

test('classifyOpener: PRONOUN+VERB', () => {
  assert.equal(classifyOpener('We file the motion.'), 'PRONOUN+VERB');
  assert.equal(classifyOpener('She argues the rule.'), 'PRONOUN+VERB');
});

test('classifyOpener: DET+NOUN', () => {
  assert.equal(classifyOpener('The court ruled.'), 'DET+NOUN');
  assert.equal(classifyOpener('A motion was filed.'), 'DET+NOUN');
});

test('classifyOpener: WHEN/IF+CLAUSE', () => {
  assert.equal(classifyOpener('When the court rules, parties react.'), 'WHEN/IF+CLAUSE');
  assert.equal(classifyOpener('If the rule applies, it binds.'), 'WHEN/IF+CLAUSE');
});

test('classifyOpener: PARTICIPLE', () => {
  assert.equal(classifyOpener('Reviewing the order, the judge noted...'), 'PARTICIPLE');
});

test('classifyOpener: PREPOSITIONAL', () => {
  assert.equal(classifyOpener('In Florida, the rule binds.'), 'PREPOSITIONAL');
  assert.equal(classifyOpener('Under the new opinion, lawyers must disclose.'), 'PREPOSITIONAL');
});

test('openerVarianceFlag: triggers when 3+ of first 5 share bucket', () => {
  const sentences = [
    'The court ruled.',
    'A motion was filed.',
    'The opinion is binding.',
    'She argues otherwise.',
    'When parties disagree, briefs follow.'
  ];
  const flag = openerVarianceFlag(sentences);
  assert.equal(flag.flagged, true);
  assert.equal(flag.bucket, 'DET+NOUN');
  assert.equal(flag.count, 3);
});

test('openerVarianceFlag: passes when distribution is varied', () => {
  const sentences = [
    'The court ruled.',
    'When the rule changed, firms adapted.',
    'Reviewing the briefs, parties responded.',
    'In Florida, this matters.',
    'She filed the appeal.'
  ];
  const flag = openerVarianceFlag(sentences);
  assert.equal(flag.flagged, false);
});

test('repeatedShapeRuns: flags 3+ consecutive same-bucket sentences', () => {
  const sentences = [
    'Mixed opener here.',
    'The court ruled.',
    'A motion was filed.',
    'The opinion binds.',
    'When change comes, adapt.'
  ];
  const runs = repeatedShapeRuns(sentences);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].bucket, 'DET+NOUN');
  assert.equal(runs[0].length, 3);
  assert.equal(runs[0].startIndex, 1);
});

test('repeatedShapeRuns: no run when broken by other buckets', () => {
  const sentences = [
    'The court ruled.',
    'When change comes, adapt.',
    'A motion was filed.'
  ];
  assert.deepEqual(repeatedShapeRuns(sentences), []);
});

import { longSentences, prepChainSentences, abstractNounRatio } from './mechanical.mjs';

test('longSentences: flags >35 word sentences', () => {
  const long = 'A ' + 'word '.repeat(40).trim() + '.';
  const out = longSentences([long, 'Short one.']);
  assert.equal(out.length, 1);
  assert.equal(out[0].words, 41);
});

test('longSentences: passes <=35 word sentences', () => {
  const fine = 'word '.repeat(30).trim() + '.';
  assert.equal(longSentences([fine]).length, 0);
});

test('prepChainSentences: flags >2 prepositional phrases in a row', () => {
  const s = 'The policy of the firm in the office on the second floor was changed.';
  const out = prepChainSentences([s]);
  assert.equal(out.length, 1);
});

test('prepChainSentences: passes 2 prep phrases', () => {
  const s = 'The policy of the firm in the office was changed.';
  const out = prepChainSentences([s]);
  assert.equal(out.length, 0);
});

test('abstractNounRatio: counts -tion -ment -ity -ness -ance suffixes per 100 words', () => {
  const text = 'The implementation of the regulation requires documentation and validation.';
  const r = abstractNounRatio(text);
  assert.equal(r.count, 4);
  assert.ok(r.ratio > 30);
});

test('abstractNounRatio: low for concrete prose', () => {
  const text = 'The dog ran across the field. A bird flew over the fence.';
  const r = abstractNounRatio(text);
  assert.equal(r.count, 0);
  assert.equal(r.ratio, 0);
});

import { CORPUS } from './corpus.mjs';

test('CORPUS: has both human and ai distributions for load-bearing metrics', { skip: CORPUS === null ? 'no corpus shipped (stub); see skills/clear-copy/references/corpus-construction.md' : false }, () => {
  const required = ['sentStdev', 'sentMean', 'paraStdev', 'paraMean', 'flesch', 'abstractRatio'];
  for (const m of required) {
    assert.ok(CORPUS.human[m], `human.${m} missing`);
    assert.ok(CORPUS.ai[m], `ai.${m} missing`);
  }
});

import { scoreText, exitCode } from './decision.mjs';
import { formatReport } from './format.mjs';

// Build a clean stats object with no flags
function cleanStats(overrides = {}) {
  return {
    sentenceCount: 10,
    paragraphCount: 3,
    sentMean: 15,
    sentStdev: 7.0,
    paraMean: 3,
    paraStdev: 1.2,
    flesch: 55,
    abstractRatio: 3.0,
    hedgeHits: [],
    longSentences: [],
    prepChains: [],
    repeatedShapeRuns: [],
    openerVariance: { flagged: false, bucket: null, count: 0 },
    ...overrides,
  };
}

test('scoreText: clean text scores >= 90', () => {
  const result = scoreText(cleanStats());
  assert.ok(result.score >= 90, `expected >= 90, got ${result.score}`);
  assert.equal(result.verdict, 'PASS');
});

test('scoreText: text with 1 hedge scores 97', () => {
  const result = scoreText(cleanStats({
    hedgeHits: [{ line: 1, phrase: 'in today\'s landscape' }],
  }));
  assert.equal(result.score, 97);
  assert.equal(result.verdict, 'PASS');
});

test('scoreText: text with 5 long sentences scores around 90', () => {
  const longs = Array.from({ length: 5 }, (_, i) => ({
    index: i, sentence: 'word '.repeat(40).trim() + '.', words: 40,
  }));
  const result = scoreText(cleanStats({ longSentences: longs }));
  // 5 * 2 = 10 pts deducted
  assert.equal(result.score, 90);
});

test('scoreText: AI-uniform range (sentMean 25, stdev 3.5) with multiple flags scores below 60', () => {
  // sentMean > 24: -8, sentStdev < 4.0: -10, abstract > 7: -5, opener: -5,
  // 3 hedges * 3: -9, repeated-shape run of 3: -6. Total: -43. Score: 57.
  const aiResult = scoreText(cleanStats({
    sentMean: 25,
    sentStdev: 3.5,
    abstractRatio: 8,
    openerVariance: { flagged: true, bucket: 'DET+NOUN', count: 4 },
    hedgeHits: [
      { line: 1, phrase: 'it is worth noting' },
      { line: 2, phrase: 'when it comes to' },
      { line: 3, phrase: "in today's landscape" },
    ],
    repeatedShapeRuns: [
      { bucket: 'DET+NOUN', length: 3, startIndex: 0 },
    ],
  }));
  assert.ok(aiResult.score < 60, `expected < 60, got ${aiResult.score}`);
});

test('scoreText: score floors at 0', () => {
  // Pile on every possible penalty
  const longs = Array.from({ length: 25 }, (_, i) => ({
    index: i, sentence: 'word '.repeat(40).trim() + '.', words: 40,
  }));
  const hedges = Array.from({ length: 15 }, (_, i) => ({ line: i + 1, phrase: 'hedge' }));
  const result = scoreText(cleanStats({
    sentMean: 30,
    sentStdev: 2.0,
    abstractRatio: 10,
    openerVariance: { flagged: true, bucket: 'DET+NOUN', count: 4 },
    longSentences: longs,
    hedgeHits: hedges,
  }));
  assert.equal(result.score, 0);
});

test('exitCode: 80 -> 0 (PASS)', () => {
  assert.equal(exitCode('PASS'), 0);
});

test('exitCode: 60 -> 1 (WARN)', () => {
  assert.equal(exitCode('WARN'), 1);
});

test('exitCode: 30 -> 2 (FAIL)', () => {
  assert.equal(exitCode('FAIL'), 2);
});

test('formatReport: includes per-deduction lines and score', () => {
  const stats = cleanStats({
    sentStdev: 5.2,
    sentMean: 14.3,
    paraStdev: 1.1,
    paragraphCount: 3,
    flesch: 58,
    abstractRatio: 4.0,
    hedgeHits: [],
    longSentences: [],
    prepChains: [],
    repeatedShapeRuns: [],
    openerVariance: { flagged: false, bucket: null, count: 0 },
  });
  const scoreResult = scoreText(stats);
  const out = formatReport(stats, scoreResult);
  assert.match(out, /Score: \d+ \/ 100/);
  assert.match(out, /Sentence-length stdev: 5\.2/);
  assert.match(out, /Total deductions:/);
});

test('formatReport: shows truncated sentence excerpts for long sentences', () => {
  const longText = 'word '.repeat(50).trim() + '.';
  const stats = cleanStats({
    longSentences: [{ index: 3, sentence: longText, words: 50 }],
  });
  const scoreResult = scoreText(stats);
  const out = formatReport(stats, scoreResult);
  assert.match(out, /sentence 4/);
  // Truncated at 80 chars with ellipsis
  assert.match(out, /\.\.\."$/m);
});

test('analyze: returns full stats vector', () => {
  const text = 'The court ruled today. A motion was filed yesterday. The opinion is binding.\n\nSome firms adapted. Others did not.';
  const result = analyze(text);
  assert.ok(typeof result.sentStdev === 'number');
  assert.ok(typeof result.sentMean === 'number');
  assert.ok(typeof result.paraStdev === 'number');
  assert.ok(typeof result.flesch === 'number');
  assert.ok(Array.isArray(result.hedgeHits));
  assert.ok(Array.isArray(result.longSentences));
});

test('analyze: returns sentence count for caller threshold check', () => {
  const text = 'One. Two.';
  const result = analyze(text);
  assert.equal(result.sentenceCount, 2);
});

import { stripFrontmatter, parseFrontmatter, runFile } from './cli-helpers.mjs';

test('parseFrontmatter: extracts YAML keys', () => {
  const text = '---\ntitle: Foo\nprose_check: skip\n---\nBody here.';
  const fm = parseFrontmatter(text);
  assert.equal(fm.title, 'Foo');
  assert.equal(fm.prose_check, 'skip');
});

test('stripFrontmatter: removes YAML block', () => {
  const text = '---\ntitle: Foo\n---\nBody here.';
  assert.equal(stripFrontmatter(text), 'Body here.');
});

test('parseFrontmatter: returns empty object for no frontmatter', () => {
  assert.deepEqual(parseFrontmatter('Just body.'), {});
});

test('runFile: skips file with prose_check: skip', async () => {
  const result = await runFile(new URL('fixtures/', import.meta.url).pathname.replace(/^\//, '') + 'skip-frontmatter.md');
  assert.equal(result.skipped, true);
  assert.equal(result.reason, 'frontmatter:skip');
});

test('runFile: skips file under 5-sentence threshold', async () => {
  const result = await runFile(new URL('fixtures/', import.meta.url).pathname.replace(/^\//, '') + 'short.md');
  assert.equal(result.skipped, true);
  assert.equal(result.reason, 'below-sentence-threshold');
});

test('runFile: varied-human fixture scores PASS or WARN (code 0 or 1)', async () => {
  const result = await runFile(new URL('fixtures/', import.meta.url).pathname.replace(/^\//, '') + 'varied-human.md');
  assert.equal(result.skipped, false);
  assert.ok(result.code <= 1, `expected code 0 or 1, got ${result.code}`);
});

test('runFile: uniform-ai fixture scores FAIL (code 2)', async () => {
  const result = await runFile(new URL('fixtures/', import.meta.url).pathname.replace(/^\//, '') + 'uniform-ai.md');
  assert.equal(result.skipped, false);
  assert.equal(result.code, 2, `expected code 2, got ${result.code}`);
});
