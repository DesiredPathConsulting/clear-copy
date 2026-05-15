// Public API for the prose-check engine. Re-exports per-module functions
// and provides analyze(text) which runs the full pipeline.

import { segmentSentences, segmentParagraphs } from './segment.mjs';
import { fleschReadingEase } from './readability.mjs';
import { sentenceLengthStats, paragraphLengthStats } from './variance.mjs';
import { hedgeHits } from './hedges.mjs';
import { openerVarianceFlag, repeatedShapeRuns } from './openers.mjs';
import { longSentences, prepChainSentences, abstractNounRatio } from './mechanical.mjs';
import { vocabHits, curlyQuoteCount } from './aivocab.mjs';
import { scoreText, exitCode } from './decision.mjs';
import { formatReport } from './format.mjs';
import { CORPUS } from './corpus.mjs';
import { thresholdsFor } from './thresholds.mjs';

export function analyze(text) {
  const sentences = segmentSentences(text);
  const paragraphs = segmentParagraphs(text);
  const sl = sentenceLengthStats(sentences);
  const pg = paragraphLengthStats(paragraphs);
  const flesch = Math.round(fleschReadingEase(text) * 10) / 10;
  const an = abstractNounRatio(text);
  return {
    sentenceCount: sentences.length,
    paragraphCount: paragraphs.length,
    sentMean: sl.mean,
    sentStdev: sl.stdev,
    paraMean: pg.mean,
    paraStdev: pg.stdev,
    flesch,
    abstractRatio: an.ratio,
    hedgeHits: hedgeHits(text),
    openerVariance: openerVarianceFlag(sentences),
    repeatedShapeRuns: repeatedShapeRuns(sentences),
    longSentences: longSentences(sentences),
    prepChains: prepChainSentences(sentences),
    vocabHits: vocabHits(text),
    curlyQuotes: curlyQuoteCount(text),
  };
}

export function verdict(stats, register = 'legal') {
  const thresholds = thresholdsFor(register);
  const result = scoreText(stats, 0, thresholds);
  const code = exitCode(result.verdict);
  return { code, score: result.score, verdictTier: result.verdict, deductions: result.deductions };
}

export function report(stats, register = 'legal') {
  const thresholds = thresholdsFor(register);
  const scoreResult = scoreText(stats, 0, thresholds);
  return formatReport(stats, scoreResult, CORPUS, thresholds);
}

export { CORPUS };
export { thresholdsFor };
